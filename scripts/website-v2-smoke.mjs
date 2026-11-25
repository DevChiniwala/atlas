import {createServer} from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {chromium} from '@playwright/test';

const root=path.resolve(import.meta.dirname,'..'), out=path.join(root,'web/out');
const server=createServer((req,res)=>{
  let pathname;
  try{pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname)}catch{res.writeHead(400).end();return}
  const file=path.resolve(out,'.'+pathname+(pathname.endsWith('/')?'index.html':''));
  if(!file.startsWith(out+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404).end();return}
  const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.json':'application/json'};
  res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');fs.createReadStream(file).pipe(res);
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base=`http://127.0.0.1:${server.address().port}`;
let browser;
const checks=[],errors=[];
try{
  browser=await chromium.launch({channel:process.env.ATLAS_BROWSER_CHANNEL||'chrome',headless:true});
  const page=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
  page.on('pageerror',e=>errors.push(e.message));
  for(const theme of ['dark','light']){
    await page.goto(base+'/');
    await page.evaluate(theme=>{localStorage.setItem('atlas-theme',theme);document.documentElement.dataset.theme=theme},theme);
    for(const width of [320,375,390,768,1024,1280,1440,1920]){
      await page.setViewportSize({width,height:1000});
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${theme} overflow at ${width}`);
      checks.push(`${theme} landing layout ${width}`);
    }
    await page.setViewportSize({width:1440,height:1000});
    await page.screenshot({path:path.join(root,`docs/evidence/website-v2-${theme}.png`),fullPage:true});
  }
  await page.setViewportSize({width:390,height:844});
  await page.getByRole('button',{name:'Menu',exact:true}).click();
  await page.getByRole('dialog',{name:'Site navigation'}).waitFor();
  await page.keyboard.press('Escape');
  assert.equal(await page.getByRole('dialog',{name:'Site navigation'}).isVisible(),false);
  checks.push('mobile navigation opens and Escape restores page');
  await page.screenshot({path:path.join(root,'docs/evidence/website-v2-mobile.png'),fullPage:true});
  await page.setViewportSize({width:1440,height:1000});
  await page.goto(base+'/demo/');
  const preview=page.locator('#example');
  await preview.getByText('Scene 1 / 6',{exact:true}).waitFor();
  for(let i=1;i<=6;i++){
    await preview.getByRole('button',{name:new RegExp(`^Scene ${i}:`)}).click();
    await preview.getByText(`Scene ${i} / 6`,{exact:true}).waitFor();
    assert.equal(await preview.getByText('Eligible to land',{exact:true}).count(),i===6?1:0);
  }
  checks.push('all six chapters keep landing blocked until sample success');
  await preview.getByRole('button',{name:'Inspect diff',exact:true}).click();
  await page.getByRole('dialog').waitFor();await page.keyboard.press('Escape');
  assert.equal(await page.getByRole('dialog').isVisible(),false);checks.push('diff dialog opens and Escape closes');
  await page.goto(base+'/demo/?scene=4');
  await preview.getByText('Scene 4 / 6',{exact:true}).waitFor();
  await preview.getByRole('button',{name:'Next',exact:true}).focus();await page.keyboard.press('ArrowLeft');
  await preview.getByText('Scene 3 / 6',{exact:true}).waitFor();checks.push('scene permalink and keyboard navigation');
  await page.goto(base+'/dashboard/');await page.getByRole('button',{name:'Graph',exact:false}).click();
  await page.getByRole('button',{name:'Inspect agent session codex fix-s2'}).click();
  await page.getByRole('heading',{name:'codex',exact:true}).waitFor();
  await page.getByRole('button',{name:'Inspect AuthResponse in src/auth.ts'}).focus();await page.keyboard.press('Enter');
  await page.getByRole('heading',{name:'AuthResponse',exact:true}).waitFor();
  await page.getByRole('searchbox',{name:'Filter contracts'}).fill('missing-contract');
  await page.getByText('No contracts match this filter.').waitFor();
  await page.getByRole('button',{name:'Reset view'}).click();
  await page.getByRole('button',{name:'Zoom in',exact:true}).click();
  await page.getByLabel('Graph zoom',{exact:true}).filter({hasText:'125%'}).waitFor();
  checks.push('fixture graph keyboard inspection, filtering, reset and zoom');
  await page.screenshot({path:path.join(root,'docs/evidence/dashboard-v2-graph.png'),fullPage:true});
  await page.goto(base+'/docs/');await page.getByRole('heading',{name:'Local API reference'}).waitFor();
  await page.getByRole('heading',{name:'Configuration reference'}).waitFor();checks.push('API and policy reference rendered');
  await page.route('**/api/v1/state',route=>route.fulfill({json:{mode:'live',repository:{root:'mock-local-api'},tasks:[],claims:[],events:[],receipts:[],graph:[]}}));
  await page.route('**/api/v1/graph',route=>route.fulfill({status:503,body:'Unavailable'}));
  await page.goto(base+'/dashboard/#token=local-smoke-fixture');
  await page.getByText('LOCAL LEDGER',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Graph',exact:false}).click();
  await page.getByText('No live graph loaded.',{exact:true}).waitFor();
  assert.equal(await page.getByRole('button',{name:'Inspect AuthResponse in src/auth.ts'}).count(),0);
  checks.push('failed live graph request never displays fixture contracts');
  assert.deepEqual(errors,[]);
  const result={executed_at:new Date().toISOString(),browser:browser.version(),checks,passed:checks.length,page_errors:errors};
  fs.writeFileSync(path.join(root,'docs/evidence/website-v2-smoke.json'),JSON.stringify(result,null,2));
  console.log(JSON.stringify(result,null,2));
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve))}

import {createServer} from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {chromium} from '@playwright/test';
import {betaTag} from '../web/release.mjs';

const root=path.resolve(import.meta.dirname,'..'), out=path.join(root,'web/out');
const evidence=path.resolve(process.env.ATLAS_WEBSITE_SMOKE_OUTPUT||path.join(root,'docs/evidence'));
fs.mkdirSync(evidence,{recursive:true});
const server=createServer((req,res)=>{
  let pathname;
  try{pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname)}catch{res.writeHead(400).end();return}
  const file=path.resolve(out,'.'+pathname+(pathname.endsWith('/')?'index.html':''));
  if(!file.startsWith(out+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404).end();return}
  const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.json':'application/json','.woff2':'font/woff2'};
  res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');fs.createReadStream(file).pipe(res);
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base=`http://127.0.0.1:${server.address().port}`;
let browser;
const checks=[],errors=[];
try{
  const browserOptions=process.env.ATLAS_BROWSER_EXECUTABLE
    ? {executablePath:process.env.ATLAS_BROWSER_EXECUTABLE}
    : process.env.ATLAS_BROWSER_CHANNEL==='bundled' ? {} : {channel:process.env.ATLAS_BROWSER_CHANNEL||'chrome'};
  browser=await chromium.launch({...browserOptions,headless:true});
  const page=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
  page.on('pageerror',e=>errors.push(e.message));
  for(const theme of ['dark','light']){
    await page.goto(base+'/');
    await page.evaluate(theme=>{localStorage.setItem('atlas-theme',theme);document.documentElement.dataset.theme=theme},theme);
    for(const width of [320,375,390,412,600,601,768,1024,1280,1440,1920,3840]){
      await page.setViewportSize({width,height:1000});
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${theme} overflow at ${width}`);
      const targets = await page.getByRole('contentinfo').getByRole('link').evaluateAll(links =>
        links.map(link => {
          const {width, height} = link.getBoundingClientRect();
          return {label: link.textContent.trim(), width, height};
        })
      );
      assert.equal(targets.length, 17);
      for (const target of targets) {
        assert.ok(
          target.width >= 44 && target.height >= 44,
          `${theme} ${target.label} footer target at ${width}px measured ${target.width} × ${target.height}`
        );
      }
      checks.push(`${theme} landing layout and footer targets ${width}`);
    }
    await page.setViewportSize({width:1440,height:1000});
    await page.screenshot({path:path.join(evidence,`website-v2-${theme}.png`),fullPage:true});
  }
  await page.getByRole('heading',{level:1,name:/Agents pass alone.*Atlas proves they pass together/}).waitFor();
  const faces=await page.evaluate(async()=>{const loaded=await document.fonts.load('16px Geist');return loaded.map(face=>({family:face.family,status:face.status}));});
  assert.ok(faces.some(face=>face.family==='Geist'&&face.status==='loaded'),'self-hosted Geist font loads');
  assert.ok((await page.locator('.atlas-new-home').evaluate(el=>getComputedStyle(el).fontFamily)).startsWith('Geist'),'homepage applies Geist');
  checks.push('self-hosted homepage font loads and is applied');
  const hero=page.locator('#product');
  const lab=page.getByRole('region',{name:'Interactive ATLAS sample'});
  await lab.getByRole('button',{name:'Run two sample agents'}).press('Enter');
  await lab.getByRole('button',{name:'Inspect the clean merge'}).click();
  await lab.getByRole('button',{name:'Verify the combined code'}).click();
  await lab.getByRole('heading',{name:'Git clean. TypeScript fails.'}).waitFor();
  await lab.getByRole('button',{name:/agent\/auth Backend/}).hover();
  await lab.getByText('Backend · auth.ts',{exact:true}).waitFor();
  const clientNode=lab.getByRole('button',{name:/agent\/client Client/});
  await clientNode.click();
  await lab.getByRole('heading',{name:'Git clean. TypeScript fails.'}).hover();
  assert.equal(await clientNode.getAttribute('aria-pressed'),'true');
  await lab.getByText('Client · consumer.ts',{exact:true}).waitFor();
  checks.push('graph nodes preview on hover and keep a clicked node pinned');

  assert.equal(await lab.getByRole('link',{name:'Inspect sample receipt'}).getAttribute('href'),'/dashboard/?receipt=fixture-incompatible');
  await lab.getByRole('button',{name:'Preview the repair'}).click();
  await lab.getByRole('button',{name:'Verify the repaired candidate'}).click();
  await lab.getByRole('heading',{name:'A fresh receipt clears the gate.'}).waitFor();
  await lab.getByRole('link',{name:'Inspect sample receipt'}).click();
  await page.getByRole('heading',{name:'Verification',exact:true}).waitFor();
  await page.getByText('The repaired consumer reads subjectId and the combined typecheck passes',{exact:true}).waitFor();
  assert.equal(await page.getByRole('button',{name:/No conflict detected/}).getAttribute('aria-pressed'),'true');
  checks.push('homepage walkthrough: branches, failed typecheck, repair, passing sample receipt deep link');
  await page.goto(base+'/');
  await hero.getByText('Compare the raw terminal output',{exact:true}).click();
  assert.equal(await hero.getByRole('link',{name:'Try the interactive demo'}).getAttribute('href'),'/demo/');
  assert.equal(await hero.getByRole('link',{name:'Quickstart'}).getAttribute('href'),'/docs/getting-started/');
  await hero.getByText('CONTRACT_BREAK',{exact:false}).waitFor();
  await hero.getByRole('button',{name:'Without ATLAS'}).click();
  await hero.getByText('Combined typecheck failed',{exact:false}).waitFor();
  assert.equal(await hero.getByRole('button',{name:'Without ATLAS'}).getAttribute('aria-pressed'),'true');
  await hero.getByRole('button',{name:'With ATLAS'}).press('Enter');
  await hero.getByText('Integration blocked',{exact:false}).waitFor();
  checks.push('terminal-first hero links and keyboard comparison states');
  await page.setViewportSize({width:390,height:844});
  await page.getByRole('button',{name:'Menu',exact:true}).click();
  await page.getByRole('dialog',{name:'Site navigation'}).waitFor();
  await page.keyboard.press('Escape');
  assert.equal(await page.getByRole('dialog',{name:'Site navigation'}).isVisible(),false);
  checks.push('mobile navigation opens and Escape restores page');
  await page.screenshot({path:path.join(evidence,'website-v2-mobile.png'),fullPage:true});
  await page.setViewportSize({width:1440,height:1000});
  await page.getByRole('tab',{name:'Coordinate',exact:false}).click();
  await page.getByRole('tabpanel').getByText('atlas graph affected auth.ts AuthResponse',{exact:true}).waitFor();
  await page.keyboard.press('ArrowRight');await page.getByRole('tabpanel').getByText('atlas verify agent/a agent/b',{exact:true}).waitFor();
  checks.push('workflow tabs pointer and arrow navigation');
  await page.goto(base+'/demo/');
  await page.getByText('Open advanced inspection',{exact:true}).click();
  const preview=page.locator('#example');
  for(const name of ['Graph','Conflicts','Verify','Merge','Activity','Agents']){await preview.getByRole('button',{name,exact:true}).click();}
  checks.push('all six scenario panels render');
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
  await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{throw Error('denied')}}}));
  await preview.getByRole('button',{name:'Copy evidence'}).click();await preview.getByRole('status').getByText('Clipboard unavailable.',{exact:false}).waitFor();
  checks.push('clipboard failure offers visible fallback');
  await page.goto(base+'/demo/?scene=4');
  await lab.getByRole('heading',{name:'Git clean. TypeScript fails.'}).waitFor();
  await lab.getByRole('button',{name:'Play walkthrough',exact:true}).click();
  await lab.getByRole('heading',{name:'A fresh receipt clears the gate.'}).waitFor({timeout:12000});
  await lab.getByRole('button',{name:'Play walkthrough',exact:true}).waitFor();
  await lab.getByRole('button',{name:/04 Block/}).click();
  await page.getByText('Open advanced inspection',{exact:true}).click();
  await preview.getByText('Scene 4 / 6',{exact:true}).waitFor();
  await preview.getByRole('button',{name:'Next',exact:true}).focus();await page.keyboard.press('ArrowLeft');
  await preview.getByText('Scene 3 / 6',{exact:true}).waitFor();
  await lab.getByRole('heading',{name:'The graph finds the shared contract.'}).waitFor();
  checks.push('scene permalink, playback and keyboard navigation synchronize tour and advanced inspector');
  await page.goto(base+'/dashboard/');
  await page.getByText('Sample data',{exact:true}).waitFor();
  const rail=page.getByRole('region',{name:'Overview rail'});
  const searchReceipts=page.getByRole('searchbox',{name:'Search receipts'});
  const verdictFilter=page.getByRole('combobox',{name:'Filter receipts by verdict'});
  const selectedReceipt=page.getByRole('region',{name:'Selected receipt'});
  const rows=page.locator('.receipt-row');
  await searchReceipts.fill('FIXTURE-COMPATIBLE');
  assert.equal(await rows.count(),1);
  assert.equal(await rows.getAttribute('aria-pressed'),'true');
  await selectedReceipt.getByText('PASS',{exact:true}).waitFor();
  await searchReceipts.fill('missing-id');
  assert.equal(await rows.count(),0);
  await selectedReceipt.getByText('No evidence selected',{exact:true}).waitFor();
  assert.equal(await selectedReceipt.locator('.receipt-detail').count(),0);
  await page.getByRole('button',{name:'Clear filters'}).click();
  assert.equal(await rows.count(),2);
  await verdictFilter.selectOption('FAIL');
  await searchReceipts.fill('agent/auth');
  assert.equal(await rows.count(),1);
  await selectedReceipt.getByText('fixture-incompatible',{exact:true}).waitFor();
  await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{throw Error('denied')}}}));
  await selectedReceipt.getByRole('button',{name:'Copy receipt ID'}).click();
  await selectedReceipt.getByText('Select the ID to copy',{exact:true}).waitFor();
  checks.push('receipt search, combined verdict and branch filters, empty selection, and copy fallback');
  await selectedReceipt.getByRole('button',{name:'Open in Verification'}).click();
  await page.getByRole('heading',{level:1,name:'Verification'}).waitFor();
  assert.equal(new URL(page.url()).searchParams.get('receipt'),'fixture-incompatible');
  await page.getByRole('button',{name:'Overview',exact:true}).click();
  assert.equal(new URL(page.url()).searchParams.has('receipt'),false);
  for(const width of [320,390,768,1024,1440,3840]){
    await page.setViewportSize({width,height:840});
    const geometry=await rail.evaluate(el=>({
      padding:parseFloat(getComputedStyle(el).paddingTop),
      overflow:document.documentElement.scrollWidth>innerWidth
    }));
    assert.ok(geometry.padding<24&&!geometry.overflow,'dashboard metrics at '+width);
  }
  await page.setViewportSize({width:1440,height:960});
  checks.push('sample receipt opens its own verification and overview fits 320 through 3840 pixels');
  const touchPage = await browser.newPage({viewport:{width:320,height:760},hasTouch:true,isMobile:true});
  try {
    await touchPage.goto(base+'/dashboard/?sample=1');
    await touchPage.getByText('Sample data',{exact:true}).waitFor();
    const launcher = touchPage.getByRole('button',{name:'Jump to',exact:true});
    const bounds = await launcher.boundingBox();
    assert.ok(bounds && bounds.height >= 44 && bounds.x + bounds.width <= 320,'mobile command launcher fits');
    await launcher.tap();
    const palette = touchPage.getByRole('dialog',{name:'Jump to a section or receipt'});
    const query = palette.getByRole('combobox');
    await query.fill('fixture-incompatible');
    await palette.getByRole('option',{name:/fixture-incompatible/}).tap();
    await palette.waitFor({state:'hidden'});
    assert.equal(new URL(touchPage.url()).searchParams.get('receipt'),'fixture-incompatible');
    await touchPage.getByText('Combined contract typecheck failed',{exact:true}).waitFor();
  } finally {
    await touchPage.close();
  }
  const palette = page.getByRole('dialog',{name:'Jump to a section or receipt'});
  await page.keyboard.press('Control+k');
  const query = palette.getByRole('combobox');
  assert.ok(await query.evaluate(el=>el===document.activeElement),'shortcut focuses command search');
  await query.fill('runs');
  await query.press('Enter');
  await page.getByRole('heading',{level:1,name:'Runs',exact:true}).waitFor();
  await page.getByRole('heading',{name:'Session timeline'}).waitFor();
  await page.keyboard.press('Control+k');
  await palette.waitFor();
  await query.press('Escape');
  await palette.waitFor({state:'hidden'});
  await page.setViewportSize({width:320,height:450});
  await page.getByRole('button',{name:'Jump to',exact:true}).click();
  await query.waitFor();
  const options = palette.getByRole('option');
  const optionCount = await options.count();
  assert.ok(optionCount >= 8);
  for (let i = 1; i < optionCount; i++) await query.press('ArrowDown');
  assert.equal(await options.last().getAttribute('aria-selected'),'true');
  await options.last().evaluate(el=>{
    const list = el.parentElement.getBoundingClientRect();
    const selected = el.getBoundingClientRect();
    if (selected.top < list.top || selected.bottom > list.bottom + 1) {
      throw Error('Keyboard selection scrolled out of the result list');
    }
  });
  await query.press('Escape');
  await palette.waitFor({state:'hidden'});
  await page.setViewportSize({width:1440,height:960});
  await page.getByRole('button',{name:'Overview',exact:true}).click();
  checks.push('touch and keyboard open receipts and the timeline, and selection stays visible at 320px');
  await rail.getByRole('button',{name:/Contract graph/}).click();
  await page.reload();
  await page.getByRole('heading',{level:1,name:'Graph',exact:true}).waitFor();
  await page.getByText('Sample data',{exact:true}).waitFor();
  assert.equal(new URL(page.url()).searchParams.get('sample'),'1');
  assert.equal(new URL(page.url()).hash,'');
  checks.push('dashboard reload restores the graph and preserves sample isolation');
  const confidence=page.getByRole('heading',{name:'Dependency confidence'});
  await confidence.waitFor();
  await page.getByRole('button',{name:/Compiler-bound/}).click();
  await page.getByText('The compiler resolved this symbol reference.',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Settings',exact:true}).click();
  await page.getByRole('heading',{name:'Verification controls'}).waitFor();
  await page.getByText('Read-only example',{exact:true}).waitFor();
  const sandbox=page.locator('.atlas-policy-sandbox');
  await sandbox.getByRole('combobox',{name:'Required typecheck'}).selectOption('skipped');
  await sandbox.getByRole('status').getByText('Landing blocked',{exact:true}).waitFor();
  await sandbox.getByRole('combobox',{name:'Required typecheck'}).selectOption('passed');
  await sandbox.getByRole('checkbox',{name:'Receipt matches the current candidate'}).uncheck();
  await sandbox.getByRole('status').getByText('The receipt belongs to a different candidate tree.',{exact:true}).waitFor();
  await sandbox.getByRole('checkbox',{name:'Receipt matches the current candidate'}).check();
  await sandbox.getByRole('status').getByText('Eligible to land',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Overview',exact:true}).click();
  checks.push('overview rail, compiler confidence filter, and hosted verification sandbox');
  assert.equal(await page.getByText('Sample data',{exact:true}).count(),1);
  await page.getByRole('button',{name:/No conflict detected/}).click();
  await page.getByRole('heading',{name:'Verification evidence'}).waitFor();
  assert.equal(await page.getByRole('button',{name:/No conflict detected/}).getAttribute('aria-pressed'),'true');
  await page.getByRole('button',{name:'Runs',exact:true}).click();
  await page.getByRole('heading',{name:'Recorded sessions'}).waitFor();
  await page.locator('.atlas-session summary').first().press('Enter');
  assert.equal(await page.locator('.atlas-session').first().getAttribute('open'),'');
  await page.getByRole('heading',{name:'Event ledger'}).waitFor();
  checks.push('dashboard sample notice, receipt selection, and expandable session details');
  for(const width of [320,390,768]){
    await page.setViewportSize({width,height:840});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`dashboard overflow at ${width}`);
    const nav=page.getByRole('navigation',{name:'Dashboard sections'});
    assert.equal(await nav.getByRole('button').count(),6);
    assert.ok(await nav.evaluate(el=>el.scrollWidth<=el.clientWidth),`dashboard sections hidden at ${width}`);
  }
  checks.push('dashboard stays within 320–768px viewports');
  await page.setViewportSize({width:1440,height:1000});
  await page.getByRole('button',{name:'Graph',exact:true}).click();
  await page.getByRole('button',{name:'Inspect agent session codex fix-s2'}).click();
  await page.getByRole('heading',{name:'codex',exact:true}).waitFor();
  const filter=page.getByRole('searchbox',{name:'Filter contracts'});
  const consumer=page.getByRole('button',{name:'Inspect LoginPage in src/consumer.ts'});
  await filter.fill('codex');
  assert.equal(await page.getByRole('button',{name:'Inspect AuthResponse in src/auth.ts'}).count(),0);
  await consumer.press('Space');
  await page.getByText('codex / refs/heads/agent/client',{exact:true}).waitFor();
  await filter.fill('ccc333');
  await consumer.waitFor();
  await filter.fill('bbb222');
  assert.equal(await consumer.count(),0);
  await filter.fill('');
  checks.push('graph agent and snapshot filters identify the correct consumer session');
  await page.getByRole('button',{name:'Inspect AuthResponse in src/auth.ts'}).focus();await page.keyboard.press('Enter');
  await page.getByRole('heading',{name:'AuthResponse',exact:true}).waitFor();
  await page.getByRole('searchbox',{name:'Filter contracts'}).fill('missing-contract');
  await page.getByText('No contracts match this filter.').waitFor();
  await page.getByRole('button',{name:'Reset view'}).click();
  await page.getByRole('button',{name:'Zoom in',exact:true}).click();
  await page.getByLabel('Graph zoom',{exact:true}).filter({hasText:'125%'}).waitFor();
  checks.push('fixture graph keyboard inspection, filtering, reset and zoom');
  await page.screenshot({path:path.join(evidence,'dashboard-v2-graph.png'),fullPage:true});
  await page.getByRole('button',{name:'Open receipt fixture-incompatible',exact:true}).first().click();
  await page.getByRole('note',{name:'Sample workspace'}).waitFor();
  await page.getByText('Combined contract typecheck failed',{exact:true}).waitFor();
  assert.equal(new URL(page.url()).searchParams.get('receipt'),'fixture-incompatible');
  checks.push('fixture graph opens the exact local sample receipt');
  for(const route of ['/downloads/','/integrations/','/benchmarks/','/open-source/','/changelog/','/teams/','/security/','/manifesto/',...['getting-started','concepts','cli','integrations','opencrawl','security'].map(slug=>`/docs/${slug}/`)]){const response=await page.goto(base+route);assert.equal(response.status(),200);await page.locator('h1').waitFor();await page.setViewportSize({width:320,height:900});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`mobile overflow: ${route}`);await page.setViewportSize({width:1440,height:1000});}
  checks.push('all new static routes load directly without 320px overflow');
  const feedbackURL='https://github.com/DevChiniwala/atlas/issues/new?template=first_run.yml';
  await page.goto(base+'/teams/');
  for (const label of ['Tell us what your team needs','GitHub Issues']) {
    assert.equal(await page.getByRole('link',{name:label,exact:true}).getAttribute('href'),feedbackURL);
  }
  assert.equal(await page.locator('a[href$="/discussions"]').count(),0);
  await page.goto(base+'/open-source/');
  assert.equal(await page.getByRole('link',{name:'Share first-run feedback',exact:true}).getAttribute('href'),feedbackURL);
  assert.equal(await page.locator('a[href$="/discussions"]').count(),0);
  await page.getByRole('contentinfo').getByText(`Candidate ${betaTag}`,{exact:true}).waitFor();
  checks.push('V3 feedback opens the GitHub issue form and the local footer labels the beta candidate');
  await page.goto(base+'/downloads/');
  await page.getByRole('note',{name:'Retention warning'}).getByText('atlas prune',{exact:true}).waitFor();
  const feedback=()=>page.getByRole('link',{name:/^give feedback on GitHub$/i}).getAttribute('href');
  assert.equal(await feedback(),feedbackURL);
  await page.goto(base+'/docs/getting-started/');
  assert.equal(await feedback(),feedbackURL);
  await page.getByRole('heading',{name:'1. Install a release package',exact:true}).waitFor();
  await page.locator('pre').filter({hasText:'pnpm demo --text'}).waitFor();
  await page.getByRole('link',{name:'setup guide',exact:true}).click();
  await page.locator('#verification-setup').waitFor();
  await page.getByText('atlas --repo /path/to/repo config explain --text',{exact:true}).waitFor();
  assert.equal(new URL(page.url()).hash,'#verification-setup');
  await page.goto(base+'/docs/getting-started/');
  await page.getByText('CONTRACT_BREAK',{exact:true}).waitFor();
  await page.getByRole('link',{name:'explore the sample workspace'}).click();
  await page.getByRole('note',{name:'Sample workspace'}).waitFor();
  assert.equal(await feedback(),feedbackURL);
  checks.push('beta retention warning, read-only verification setup and isolated sample links');
  checks.push('package-first quickstart and fixed GitHub feedback links on downloads, docs and dashboard');
  await page.goto(base+'/docs/');await page.getByRole('heading',{name:'Local API reference'}).waitFor();
  await page.getByRole('heading',{name:'Configuration reference'}).waitFor();checks.push('API and policy reference rendered');
  await page.route('**/api/v1/state',route=>route.fulfill({json:{mode:'live',repository:{root:'mock-local-api'},tasks:[],claims:[],events:[],receipts:[],graph:[]}}));
  await page.route('**/api/v1/graph',route=>route.fulfill({status:503,body:'Unavailable'}));
  await page.goto(base+'/dashboard/#token=local-smoke-fixture');
  await page.getByText('LOCAL LEDGER',{exact:true}).waitFor();
  await page.getByText('Session and dependency data unavailable.',{exact:false}).waitFor();
  await page.getByRole('button',{name:'Runs',exact:true}).click();
  await page.getByText('Session and dependency data unavailable.',{exact:false}).waitFor();
  checks.push('overview and runs surface graph outages without hiding ledger data');
  await page.getByRole('button',{name:'Graph',exact:true}).click();
  await page.getByText('No live graph loaded.',{exact:true}).waitFor();
  assert.equal(await page.getByRole('button',{name:'Inspect AuthResponse in src/auth.ts'}).count(),0);
  checks.push('failed live graph request never displays fixture contracts');
  const start = Date.UTC(2026,11,1);
  const timeAt = minutes => new Date(start + minutes*60_000).toISOString();
  const sessions = [
    {id:'old-session',agent:'Older agent',branch_ref:'refs/heads/old',status:'ended',
      started_at:'2020-01-01T00:00:00Z',ended_at:'2020-01-01T00:01:00Z'},
    ...Array.from({length:8},(_,i)=>({
      id:'recent-'+i,agent:'Agent '+i,branch_ref:'refs/heads/recent-'+i,status:'ended',
      started_at:timeAt(2*i),ended_at:timeAt(2*i+2)
    }))
  ];
  const change = {base_sha:'abc123',head_sha:'def456',candidate_sha:'abc456'};
  await page.unroute('**/api/v1/graph');
  await page.route('**/api/v1/graph',route=>route.fulfill({json:{
    sessions,changesets:[
      {...change,id:'old-change',session_id:'old-session',created_at:'2020-01-01T00:00:30Z'},
      {...change,id:'midpoint',session_id:'recent-4',created_at:timeAt(8)}
    ],symbols:[],edges:[],decisions:[],stale_decisions:[]
  }}));
  await page.goto(base+'/dashboard/#token=local-smoke-fixture');
  await page.getByRole('button',{name:'Runs',exact:true}).click();
  const timeline = page.getByRole('region',{name:'Session timeline'});
  await timeline.waitFor();
  assert.equal(await timeline.locator('.atlas-timeline-rows > li').count(),8);
  const marker = timeline.locator('.atlas-timeline-track .atlas-timeline-mark');
  assert.equal(await marker.count(),1);
  assert.equal(await marker.evaluate(el=>el.style.left),'50%');
  checks.push('live timeline excludes old hidden sessions from the visible time scale');
  await page.route('**/api/v1/policy',route=>route.fulfill({json:{
    status:'valid',approved:true,policy_hash:'d'.repeat(64),image:'sha256:'+'a'.repeat(64),
    checks:[{index:0,timeout_seconds:30,argument_count:2}]
  }}));
  await page.route('**/api/v1/verify',async route=>{await new Promise(resolve=>setTimeout(resolve,500));return route.fulfill({status:202,json:{id:'sample-job',state:'running'}})});
  await page.route('**/api/v1/jobs/sample-job',route=>route.fulfill({json:{id:'sample-job',state:'running'}}));
  await page.route('**/api/v1/jobs/sample-job/cancel',route=>route.fulfill({status:500,body:'Unavailable'}));
  await page.getByRole('button',{name:'Verification',exact:true}).click();
  await page.getByRole('textbox',{name:'Left branch'}).fill('agent/a');
  await page.getByRole('textbox',{name:'Right branch'}).fill('agent/b');
  await page.getByRole('checkbox').check();
  await page.getByRole('button',{name:'Verify candidate'}).click();assert.equal(await page.getByRole('button',{name:'Verify candidate'}).isDisabled(),true);
  await page.getByRole('button',{name:'Cancel',exact:true}).click();await page.getByRole('alert').filter({hasText:'Cancellation request returned 500'}).waitFor();
  await page.waitForResponse(response=>response.url().endsWith('/api/v1/jobs/sample-job')&&response.status()===200);
  assert.equal(await page.getByRole('alert').filter({hasText:'Cancellation request returned 500'}).isVisible(),true);
  checks.push('pending submission disabled and cancellation failure remains visible after polling');
  assert.deepEqual(errors,[]);
  const result={executed_at:new Date().toISOString(),browser:browser.version(),checks,passed:checks.length,page_errors:errors};
  fs.writeFileSync(path.join(evidence,'website-v2-smoke.json'),JSON.stringify(result,null,2));
  console.log(JSON.stringify(result,null,2));
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve))}

import ts from 'typescript';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {snapshotFS,loadProject,ROOT} from './project.mjs';

const hash = x => createHash('sha256').update(JSON.stringify(x)).digest('hex');
const libRoot = path.resolve(path.dirname(ts.getDefaultLibFilePath({})));
const normalize = p => p.replaceAll('\\', '/');
export function analyze(files) {
  const root = ROOT+'/';
  const limitations=[];
  const fs=snapshotFS(files,limitations),project=loadProject(fs,limitations);
  const {options,names}=project;
  const allowedLib=p=>path.resolve(p).startsWith(libRoot+path.sep)&&/^lib\..*\.d\.ts$/.test(path.basename(p));
  const read=p=>fs.readFile(p) ?? (allowedLib(p)?ts.sys.readFile(p):undefined);
  const host={...ts.createCompilerHost(options),getCurrentDirectory:()=>ROOT,getCanonicalFileName:normalize,useCaseSensitiveFileNames:()=>true,fileExists:p=>read(p)!==undefined,readFile:read,readDirectory:fs.readDirectory,getDirectories:fs.getDirectories,writeFile:()=>{throw Error('emit disabled')},directoryExists:fs.directoryExists,realpath:p=>fs.canonical(p)||normalize(p),getSourceFile:(p,lang)=>{const s=read(p);return s===undefined?undefined:ts.createSourceFile(p,s,lang,true)}};
  host.trace=()=>{}; // Repository traceResolution must not corrupt the JSON channel.
  const program=ts.createProgram(names,options,host), checker=program.getTypeChecker();
  const diagnostics=[...project.errors,...ts.getPreEmitDiagnostics(program)].map(d=>{
    const loc=d.file&&d.start!==undefined?d.file.getLineAndCharacterOfPosition(d.start):null;
    return {code:d.code,path:d.file?normalize(d.file.fileName).replace(root,''):'tsconfig.json',line:loc?loc.line+1:0,column:loc?loc.character+1:0,message:ts.flattenDiagnosticMessageText(d.messageText,'\n')};
  }).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)));
  if(diagnostics.some(d=>[2307,2688,6053,2318].includes(d.code))) limitations.push('Missing modules, files or type dependencies');
  const programFiles=program.getSourceFiles().filter(s=>s.fileName.startsWith(root)).map(s=>s.fileName.slice(root.length)).sort();
  if(programFiles.some(p=>/\.[cm]?jsx?$/.test(p)))limitations.push('JavaScript sources are not supported by this analyzer');
  const symbols=[],dependencies=[],scopes=new Map();
  const location=n=>{const sf=n.getSourceFile(),loc=sf.getLineAndCharacterOfPosition(n.getStart());return {path:normalize(sf.fileName).replace(root,''),line:loc.line+1,column:loc.character+1}};
  const identity=(decl,fallback)=>{
    const loc=location(decl),name=decl.name?.getText?.()||fallback||'<module>';
    const parents=[];for(let p=decl.parent;p&&!ts.isSourceFile(p);p=p.parent)if(p.name&&[ts.SyntaxKind.ClassDeclaration,ts.SyntaxKind.FunctionDeclaration,ts.SyntaxKind.ModuleDeclaration].includes(p.kind))parents.unshift(p.name.getText());
    const qualified_name=[...parents,name].join('.'),symbol_key=hash([loc.path,qualified_name,loc.line,loc.column]);
    return {name,qualified_name,symbol_key,...loc};
  };
  const sourceScope=n=>{
    for(let p=n.parent;p&&!ts.isSourceFile(p);p=p.parent)if(p.name&&(ts.isFunctionDeclaration(p)||ts.isMethodDeclaration(p)||ts.isVariableDeclaration(p)||ts.isClassDeclaration(p)||ts.isInterfaceDeclaration(p)||ts.isTypeAliasDeclaration(p)))return identity(p);
    return identity(n.getSourceFile(),'<module>');
  };
  for(const sf of program.getSourceFiles()) {
    if(!sf.fileName.startsWith(root))continue;
    const mod=checker.getSymbolAtLocation(sf);
    for(const exp of mod?checker.getExportsOfModule(mod):[]) {
      const s=exp.flags&ts.SymbolFlags.Alias?checker.getAliasedSymbol(exp):exp;
      const decl=s.declarations?.[0];if(!decl)continue;
      const type=s.flags&ts.SymbolFlags.Type?checker.getDeclaredTypeOfSymbol(s):checker.getTypeOfSymbolAtLocation(s,decl);
      const properties=checker.getPropertiesOfType(type).map(p=>({name:p.name,type:checker.typeToString(checker.getTypeOfSymbolAtLocation(p,p.valueDeclaration||p.declarations?.[0]||decl),undefined,ts.TypeFormatFlags.NoTruncation),optional:!!(p.flags&ts.SymbolFlags.Optional)})).sort((a,b)=>a.name.localeCompare(b.name));
      const signatures=type.getCallSignatures().map(s=>checker.signatureToString(s,undefined,ts.TypeFormatFlags.NoTruncation));
      const signature={type:checker.typeToString(type,undefined,ts.TypeFormatFlags.NoTruncation),properties,signatures};
      symbols.push({...identity(decl),name:exp.name,signature,signature_hash:hash(signature)});
    }
    function visit(n){
      if(ts.isIdentifier(n)){
        let s=checker.getSymbolAtLocation(n);if(s?.flags&ts.SymbolFlags.Alias)s=checker.getAliasedSymbol(s);
        const d=s?.declarations?.[0];if(d&&d.getSourceFile()!==sf&&d.getSourceFile().fileName.startsWith(root)){
          const scope=sourceScope(n),target=identity(d,s.name);
          scopes.set(scope.symbol_key,{...scope,signature:{type:scope.name==='<module>'?'module':'scope'},signature_hash:hash(scope)});
          scopes.set(target.symbol_key,{...target,signature:{type:'declaration'},signature_hash:hash(target)});
          dependencies.push({from:{...location(n),name:scope.qualified_name,symbol_key:scope.symbol_key,declaration_line:scope.line,declaration_column:scope.column},to:target,kind:'reference',confidence:'compiler-bound'});
        }
      }
      ts.forEachChild(n,visit);
    }visit(sf);
  }
  symbols.sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)));
  return {diagnostics,symbols,scopes:[...scopes.values()].sort((a,b)=>a.symbol_key.localeCompare(b.symbol_key)),dependencies:dependencies.sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))),configuration:{...project.metadata,program_files:programFiles,unselected_typescript_files:[...fs.virtual.keys()].filter(p=>/\.(tsx?|mts|cts)$/.test(p)&&!programFiles.includes(p.slice(root.length))).map(p=>p.slice(root.length)).sort()},limitations:[...new Set(limitations)].sort()};
}
export function compare(snapshots) {
  const states=Object.fromEntries(Object.entries(snapshots).map(([k,v])=>[k,analyze(v)]));
  const key=d=>`${d.path}:${d.code}:${d.message}`;
  const existing=new Set(['base','left','right'].flatMap(k=>states[k].diagnostics.map(key)));
  const introduced=states.candidate.diagnostics.filter(d=>!existing.has(key(d)));
  const limitations=[...new Set(Object.values(states).flatMap(s=>s.limitations))];
  const candidateFiles=new Set(states.candidate.configuration.program_files);
  const previousFiles=new Set(['base','left','right'].flatMap(k=>states[k].configuration.program_files));
  for(const file of [...previousFiles].sort())if(Object.hasOwn(snapshots.candidate,file)&&!candidateFiles.has(file))limitations.push(`Candidate configuration omits previously analyzed TypeScript source: ${file}`);
  if(['base','left','right'].some(k=>states[k].diagnostics.length))limitations.push('Baseline or individual branch has compiler errors; combination attribution is limited');
  const changes=[];
  for(const side of ['left','right'])for(const old of states.base.symbols){const current=states[side].symbols.find(s=>s.name===old.name&&s.path===old.path);if(!current||current.signature_hash!==old.signature_hash){const scopeChanged=!current&&Object.hasOwn(snapshots[side],old.path)&&!states[side].configuration.program_files.includes(old.path);changes.push({side,name:old.name,path:old.path,line:old.line,before:old.signature,after:current?.signature??null,...(scopeChanged?{scope_changed:true}:{}),consumers:states[side==='left'?'right':'left'].dependencies.filter(d=>d.to.name===old.name&&d.to.path===old.path)});}}
  return {schema_version:'1',analyzer_version:`atlas-ts/3 typescript/${ts.version}`,classification:limitations.length?'UNKNOWN':introduced.length?'CONTRACT_BREAK':'NO_DETECTED_CONFLICT',introduced,changes,states,limitations};
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===path.resolve(process.argv[1])){
  if(process.argv[2]==='--health')process.stdout.write(JSON.stringify({schema_version:'1',analyzer_version:`atlas-ts/3 typescript/${ts.version}`}));
  else {let data='';for await(const chunk of process.stdin){data+=chunk;if(data.length>128*1024*1024)throw Error('input limit exceeded')}
  process.stdout.write(JSON.stringify(compare(JSON.parse(data))));}
}

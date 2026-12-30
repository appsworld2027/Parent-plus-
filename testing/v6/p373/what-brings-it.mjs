// Which import brings what into a part of the app: reads a web export made with --source-maps, and the imports of src.
//   npx expo export --platform web --output-dir <export> --source-maps && node testing/v6/p373/what-brings-it.mjs <export> src/v6/shell/V6Shell.tsx[,more roots] [file,file: who imports these]
// Prints what the roots add to the first file and the coach part (KB, not compressed), what goes when one import goes, the biggest files with their way in, and who imports the files named last.
import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
const R=path.resolve(import.meta.dirname,'../../..')+'/';const require=createRequire(R);const ts=require('typescript');const {AnyMap,eachMapping}=require('@jridgewell/trace-mapping');
const d=process.argv[2];const size=new Map();
for(const f of fs.readdirSync(d+'/_expo/static/js/web').filter(f=>f.endsWith('.js'))){const p=d+'/_expo/static/js/web/'+f,lines=fs.readFileSync(p,'utf8').split('\n'),m=new AnyMap(fs.readFileSync(p+'.map','utf8'));let q;const add=(s,n)=>{if(!s)return;const k=s.replace(R,'').replace(/^\//,'');size.set(k,(size.get(k)||0)+n)};eachMapping(m,x=>{if(q)add(q.s,x.generatedLine===q.l?x.generatedColumn-q.c:lines[q.l-1].length-q.c);q={l:x.generatedLine,c:x.generatedColumn,s:x.source}});if(q)add(q.s,lines[q.l-1].length-q.c)}
const ext=['.web.ts','.web.tsx','.ts','.tsx','.web.js','.js','.json','/index.web.ts','/index.ts','/index.tsx'];
const res=(from,s)=>{if(!s.startsWith('.'))return 'nm:'+s;const b=path.join(path.dirname(from),s);if(fs.existsSync(R+b)&&fs.statSync(R+b).isFile())return b;for(const e of ext)if(fs.existsSync(R+b+e))return b+e;return null};
const edges=new Map();
const get=f=>{if(edges.has(f))return edges.get(f);const out=new Set();edges.set(f,out);if(f.startsWith('nm:')||!/\.tsx?$|\.js$/.test(f))return out;const js=ts.transpileModule(fs.readFileSync(R+f,'utf8'),{fileName:f,compilerOptions:{target:99,module:99,jsx:4}}).outputText;const sf=ts.createSourceFile('x.js',js,99,false);
 for(const n of sf.statements)if((ts.isImportDeclaration(n)||ts.isExportDeclaration(n))&&n.moduleSpecifier){const r=res(f,n.moduleSpecifier.text);if(r)out.add(r)}
 const v=n=>{if(ts.isCallExpression(n)&&n.expression.kind===ts.SyntaxKind.Identifier&&n.expression.text==='require'&&n.arguments[0]?.text){const r=res(f,n.arguments[0].text);if(r&&/\.(t|j)sx?$|json$/.test(r))out.add(r)}ts.forEachChild(n,v)};v(sf);return out};
export const reach=(roots,skip=()=>false)=>{const seen=new Map(roots.map(r=>[r,null])),q=[...roots];while(q.length){const f=q.shift();for(const t of get(f))if(!seen.has(t)&&!skip(f,t)){seen.set(t,f);q.push(t)}}return seen};
export const kb=set=>[...set].reduce((n,f)=>n+(size.get(f)||0),0)/1000;
const base=new Set(reach(['index.ts','src/start/Coach.tsx']).keys());
const homeRoots=process.argv[3].split(','),all=reach(homeRoots),mine=[...all.keys()].filter(f=>!base.has(f));
console.log('own src KB beyond first+coach:',kb(mine).toFixed(0),'modules',mine.length);
const edgesList=[];for(const f of mine)for(const t of get(f))if(!base.has(t))edgesList.push([f,t]);
const total=kb(all.keys());const gain=[];
for(const [f,t] of edgesList){const r=reach(homeRoots,(a,b)=>a===f&&b===t);const g=total-kb([...r.keys()]);if(g>4)gain.push([g,f,t])}
gain.sort((a,b)=>b[0]-a[0]);for(const g of gain.slice(0,45))console.log(g[0].toFixed(1),g[1],'->',g[2]);
const chain=f=>{const c=[];for(let x=f;x;x=all.get(x))c.push(x.replace('src/',''));return c.join(' < ')};
console.log('--- biggest'); for(const f of mine.sort((a,b)=>(size.get(b)||0)-(size.get(a)||0)).slice(0,45))console.log((size.get(f)||0)/1000|0,chain(f));
console.log('--- importers inside home graph');
for(const h of (process.argv[4]||'').split(',').filter(Boolean)){console.log(h,(size.get(h)||0)/1000|0,'<=',mine.filter(f=>get(f).has(h)).join('  '))}

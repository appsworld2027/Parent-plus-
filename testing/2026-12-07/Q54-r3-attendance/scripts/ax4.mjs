import fs from 'node:fs';
export default async function({getPage,L,log}){ const p=await getPage('coach'); const axe=fs.readFileSync('/home/user/Parent-plus-/node_modules/axe-core/axe.min.js','utf8'); await p.evaluate(axe);
 const r=await p.evaluate(async()=>{ const x=await window.axe.run(document,{runOnly:['color-contrast','label-content-name-mismatch']}); return x.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>(n.html||'').slice(0,80)+' :: '+((n.any[0]&&n.any[0].message)||'').slice(0,130))})); }); log(JSON.stringify(r)); }

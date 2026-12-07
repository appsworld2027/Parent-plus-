import fs from 'node:fs';
export default async function({page,L,log}){
  const AXE=fs.readFileSync('/home/user/Parent-plus-/node_modules/axe-core/axe.min.js','utf8'); await page.evaluate(AXE);
  const v=await page.evaluate(async()=>{ const r=await axe.run(document,{runOnly:['label-content-name-mismatch']}); return r.violations.flatMap(x=>x.nodes.map(n=>n.html.slice(0,170))); }); log(JSON.stringify(v));
}

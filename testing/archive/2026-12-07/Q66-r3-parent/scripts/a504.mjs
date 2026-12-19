import fs from 'node:fs';
export default async function({page,L,log,q}){
  const axe=fs.readFileSync('/home/user/Parent-plus-/node_modules/axe-core/axe.min.js','utf8');
  await page.reload({waitUntil:'networkidle'}); await page.waitForTimeout(5000);
  await page.evaluate(axe); const r=await page.evaluate(async()=>{ const x=await window.axe.run(document,{runOnly:['label-content-name-mismatch','aria-dialog-name'],resultTypes:['violations']}); return x.violations.flatMap(v=>v.nodes.map(n=>v.id+' | '+n.html.slice(0,170).replace(/\s+/g,' '))); });
  log('HOME label/name nodes:\n'+r.join('\n'));
  await page.getByRole('button',{name:'Add a child',exact:true}).first().click(); await page.waitForTimeout(1200);
  await page.evaluate(axe); const r2=await page.evaluate(async()=>{ const x=await window.axe.run(document,{runOnly:['aria-dialog-name'],resultTypes:['violations']}); return x.violations.flatMap(v=>v.nodes.map(n=>v.id+' | '+n.html.slice(0,300).replace(/\s+/g,' '))); }); log('SHEET dialog nodes:\n'+r2.join('\n'));
  await L.shot(page,'QA-DEF-504','01-add-child-sheet-axe-dialog');
}

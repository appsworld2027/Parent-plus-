import fs from 'node:fs';
export default async function({page,L,log}){
  const AXE=fs.readFileSync('/home/user/Parent-plus-/node_modules/axe-core/axe.min.js','utf8');
  await page.reload({waitUntil:'networkidle'}); await page.waitForTimeout(5000); await page.evaluate(AXE);
  const v=await page.evaluate(async()=>{ const r=await axe.run(document,{runOnly:['wcag2a','wcag2aa','wcag21a','wcag21aa']}); return r.violations.map(x=>x.id+' ('+x.impact+') x'+x.nodes.length); });
  log('AXE parent Home 390x844 violations: '+JSON.stringify(v)); log('role=heading count: '+await page.locator('[role=heading],h1,h2,h3').count());
}

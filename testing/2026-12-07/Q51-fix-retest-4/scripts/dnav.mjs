// QA-DEF-503 (capture button outside the tablist, between Week and Together; axe aria-required-children clean) and
// QA-DEF-2209 Parent side (below 320 px: icon-only tabs with full accessible names). role=parent.
import fs from 'node:fs'; import { createRequire } from 'node:module';
const axeSrc=fs.readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'),'utf8');
export default async function({page,L,log}){
  const runAxe=async(tag)=>{ await page.addScriptTag({content:axeSrc}); const r=await page.evaluate(async()=>{ const x=await window.axe.run(document,{runOnly:{type:'rule',values:['aria-required-children','aria-required-parent','button-name','aria-allowed-role']}}); return {violations:x.violations.map(v=>({id:v.id,impact:v.impact,n:v.nodes.length,targets:v.nodes.slice(0,3).map(n=>n.target.join(' '))})),passes:x.passes.map(p=>p.id+':'+p.nodes.length)}; }); log(`axe ${tag}: violations=${JSON.stringify(r.violations)} passes=${r.passes.join(',')}`); return r; };
  const nav=async(tag)=>page.evaluate(()=>{ const tl=[...document.querySelectorAll('[role=tablist]')].map(t=>({owns:t.getAttribute('aria-owns'),kids:[...t.children].map(k=>k.getAttribute('role')+':'+(k.getAttribute('aria-label')||k.innerText).trim()), w:t.getBoundingClientRect().width}));
    const items=[...document.querySelectorAll('[aria-label^="Parent "],[aria-label="Log a family moment"]')].filter(e=>e.offsetParent).map(e=>{ const r=e.getBoundingClientRect(); return {role:e.getAttribute('role'),name:e.getAttribute('aria-label'),text:e.innerText.trim(),x:Math.round(r.x),w:Math.round(r.width),inTablist:!!e.closest('[role=tablist]')}; });
    return {tl,items}; });
  await page.waitForTimeout(3000);
  let n=await nav('390'); log('390x844 tablists: '+JSON.stringify(n.tl)); log('390x844 nav items (DOM order): '+JSON.stringify(n.items));
  await L.shot(page,'QA-DEF-503','01-parent-home-390'); await runAxe('390x844');
  await page.setViewportSize({width:1280,height:800}); await page.waitForTimeout(1500); await runAxe('1280x800');
  await page.setViewportSize({width:195,height:422}); await page.waitForTimeout(2000);
  n=await nav('195'); log('195x422 nav items: '+JSON.stringify(n.items)); await L.shot(page,'QA-DEF-2209','01-parent-195x422');
  await page.setViewportSize({width:319,height:700}); await page.waitForTimeout(1500); n=await nav('319'); log('319 nav items: '+JSON.stringify(n.items.map(i=>i.name+'|'+i.text))); await L.shot(page,'QA-DEF-2209','02-parent-319');
  await page.setViewportSize({width:320,height:700}); await page.waitForTimeout(1500); n=await nav('320'); log('320 nav items: '+JSON.stringify(n.items.map(i=>i.name+'|'+i.text))); await L.shot(page,'QA-DEF-2209','03-parent-320');
  // keyboard order: Tab through the nav
  await page.setViewportSize({width:390,height:844}); await page.waitForTimeout(1500);
  await page.getByRole('tab',{name:'Parent Home',exact:true}).focus(); const order=[];
  for(let i=0;i<4;i++){ await page.keyboard.press('Tab'); order.push(await page.evaluate(()=>document.activeElement?.getAttribute('aria-label'))); }
  log('keyboard order after Parent Home: '+JSON.stringify(order));
}

import fs from 'node:fs'; import {goStudents} from './h.mjs';
export default async function({getPage,L,log}){ const p=await getPage('coach'); const axe=fs.readFileSync('/home/user/Parent-plus-/node_modules/axe-core/axe.min.js','utf8');
 const kr=p.getByRole('button',{name:'Keep reviewing'}); if(await kr.count()) await kr.click(); const bk=p.getByRole('button',{name:'Back to student entry'}); if(await bk.count()){ await bk.click(); await p.waitForTimeout(800); }
 await goStudents(p); await p.getByRole('button',{name:/Scan student list/}).first().click(); await p.waitForTimeout(2000);
 const ov=async(l)=>{ const o=await p.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth})); log(`W ${l}: ${o.sw}/${o.cw} ${o.sw>o.cw+1?'HORIZONTAL SCROLL':'ok'}`); };
 for(const [w,h] of [[320,640],[390,844],[768,1024],[1440,900],[568,320],[844,390],[1024,768]]){ await p.setViewportSize({width:w,height:h}); await p.waitForTimeout(700); await ov('scan '+w+'x'+h); await L.shot(p,'core-roster-scan-X-030',`scan-${w}x${h}`); }
 await p.setViewportSize({width:390,height:844}); await p.evaluate(axe); const r=await p.evaluate(async()=>{ const x=await window.axe.run(document,{resultTypes:['violations']}); return x.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.slice(0,3).map(n=>(n.html||'').slice(0,90)+' :: '+((n.any[0]&&n.any[0].message)||'').slice(0,110))})); });
 for(const v of r) log(`AXE scan ${v.id} (${v.impact}): `+(v.id==='region'||v.id==='landscape-one-main'?'':v.nodes.join(' || '))); await L.shot(p,'core-roster-scan-X-028','scan-axe-390');
 await p.setViewportSize({width:195,height:422}); await p.waitForTimeout(600); await ov('scan 200%'); await L.shot(p,'core-roster-scan-X-029','scan-200pct'); await p.setViewportSize({width:390,height:844});
 // keyboard order
 const order=[]; await p.locator('body').click({position:{x:5,y:5}}).catch(()=>{}); for(let i=0;i<12;i++){ await p.keyboard.press('Tab'); order.push(await p.evaluate(()=>{ const e=document.activeElement; return (e.getAttribute('aria-label')||e.innerText||e.tagName).trim().slice(0,32); })); } log('TAB order scan: '+order.join(' > ')); }

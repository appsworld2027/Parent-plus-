import fs from 'node:fs'; import {today} from './h.mjs'; import {openSched as openAtt} from './h6.mjs';
export default async function({getPage,L,log}){ const p=await getPage('coach'); const axe=fs.readFileSync('/home/user/Parent-plus-/node_modules/axe-core/axe.min.js','utf8');
 const runAxe=async(label)=>{ await p.evaluate(axe); const r=await p.evaluate(async()=>{ const x=await window.axe.run(document,{resultTypes:['violations']}); return x.violations.map(v=>({id:v.id,impact:v.impact,n:v.nodes.length})); }); log('AXE '+label+': '+(r.length?r.map(v=>`${v.id}(${v.impact},${v.n})`).join(', '):'no violations')); return r; };
 const overflow=async(label)=>{ const o=await p.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,bw:document.body.scrollWidth})); log(`W ${label}: scrollWidth=${o.sw} clientWidth=${o.cw} ${o.sw>o.cw+1?'HORIZONTAL SCROLL':'ok'}`); };
 const sizes=[[320,640],[390,844],[768,1024],[1440,900]];
 // Today alerts
 await today(p); await p.waitForTimeout(4000);
 for(const [w,h] of sizes){ await p.setViewportSize({width:w,height:h}); await p.waitForTimeout(800); await p.getByText('Attendance alerts').first().scrollIntoViewIfNeeded().catch(()=>{}); await overflow('today-alerts '+w); await L.shot(p,'attendance-patterns-X-018',`today-alerts-${w}`); }
 await p.setViewportSize({width:390,height:844}); await runAxe('today');
 // attendance screen
 await openAtt(p,'22:10'); await p.waitForTimeout(1500);
 for(const [w,h] of sizes){ await p.setViewportSize({width:w,height:h}); await p.waitForTimeout(800); await overflow('attendance '+w); await L.shot(p,'signal-attendance-X-021',`attendance-${w}`); }
 await p.setViewportSize({width:390,height:844}); await runAxe('attendance');
 // 200% zoom
 await p.setViewportSize({width:195,height:422}); await p.waitForTimeout(800); await overflow('attendance 200% (195x422)'); await L.shot(p,'core-roster-scan-X-029','attendance-200pct'); await p.setViewportSize({width:390,height:844}); }

import {openSched as openAtt} from './h6.mjs';
export default async function({getPage,L,log}){ const p=await getPage('coach',[392,844]); await openAtt(p,'22:10'); await p.waitForTimeout(1500);
 log('device2 22:10: '+JSON.stringify((await L.btns(p)).filter(x=>/Apply|Fill/i.test(x)))); await L.shot(p,'smart-attendance-defaults-X-006','03-device2-same-n');
 // SD-12: delay history reads while opening 22:10, go back, open the saved 17:30 class
 const bk=p.getByRole('button',{name:'Back to classes',exact:true}); await bk.click(); await p.waitForTimeout(800);
 await p.route(/rest\/v1\/(attendance|class_sessions)\?/,async r=>{ await new Promise(s=>setTimeout(s,6000)); r.continue().catch(()=>{}); });
 await p.getByRole('button',{name:/^Attendance for Weekday U14 at 22:10/}).click(); await p.waitForTimeout(1200);
 await p.getByRole('button',{name:'Back to classes',exact:true}).click().catch(()=>{}); await p.waitForTimeout(500);
 await p.getByRole('button',{name:/^Attendance for Weekday U14 at 17:30/}).click(); await p.waitForTimeout(10000);
 const t=await L.text(p,1800); log('on 17:30 after late history result: '+t.split('\n').filter(l=>/2026-12-07 \d\d:\d\d|marked|Fill|Apply/i.test(l)).join(' / ')); log('fill buttons: '+JSON.stringify((await L.btns(p)).filter(x=>/Fill|Apply/i.test(x)))); await L.shot(p,'smart-attendance-defaults-SC-004','01-late-result-ignored'); await p.unroute(/rest\/v1\/(attendance|class_sessions)\?/); }

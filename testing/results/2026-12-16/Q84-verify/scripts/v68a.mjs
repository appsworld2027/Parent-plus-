import {H,newCoach,goTab,signin} from './hc.mjs';
const br=await H.launch();const c=await H.ctx(br);const p=await c.newPage();
try{await newCoach(p,'qa-q84-coachht@example.test','QA Q84 Tutor','QA-Q84 Tuition');}catch(e){console.log('newCoach failed (exists?)',e.message.slice(0,80));await signin(p,'qa-q84-coachht@example.test');}
let t=await H.body(p);console.log(t.slice(0,300));
if(/Start with one class/.test(t)){
 await p.getByLabel('Class name').fill('Science Grade 7');await p.getByLabel('Start time today (24-hour)').fill('20:00');await p.getByLabel('First names, one per line').fill('Zoya QA\nIshaan QA\nZoya QA');
 await p.getByRole('button',{name:'Create my class'}).click();await p.waitForTimeout(6000);t=await H.body(p);console.log('AFTER QS:',t.slice(0,700),'alert=',await H.alerts(p));await H.shot(p,'V68-J2-03','qs');
}
await br.close();

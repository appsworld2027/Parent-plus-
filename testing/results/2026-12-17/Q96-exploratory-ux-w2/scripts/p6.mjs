import * as H from './ui.mjs';
const b=await H.launch();const c=await H.ctx(b);const p=await c.newPage();
await H.login(p,'qa-q96-tutor@example.test');await p.waitForTimeout(3000);
await H.tab(p,'Students');
await p.getByRole('button',{name:'Add a student'}).click();await p.waitForTimeout(2000);
console.log('ADD:',await H.body(p));await H.els(p);await H.shot(p,'p6','addstudent');
// empty save
const sv=p.getByRole('button',{name:/Save|Add student|Add child/i}).first();
console.log('savebtn',await sv.innerText().catch(()=>'none'));
await sv.click().catch(()=>{});await p.waitForTimeout(1500);
console.log('EMPTYSAVE:',await H.alerts(p),'||',(await H.body(p)).slice(0,300));await H.shot(p,'p6','emptysave');
await b.close();

import * as H from './ui.mjs';
const b=await H.launch();const c=await H.ctx(b);const p=await c.newPage();
await H.login(p,'qa-q96-tutor@example.test');await p.waitForTimeout(3000);
for(const t of ['Schedule','Students','Fees']){
 await p.getByRole('button',{name:new RegExp('^'+t)}).first().click().catch(e=>console.log('nonav',t));await p.waitForTimeout(2500);
 console.log('\n=== '+t+':',await H.body(p));await H.els(p);await H.shot(p,'p4',t);}
await p.getByRole('button',{name:'Menu'}).click();await p.waitForTimeout(1500);
console.log('\n=== MENU:',await H.body(p));await H.els(p);await H.shot(p,'p4','menu');
await b.close();

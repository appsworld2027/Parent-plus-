import * as H from './hl.mjs';
const b=await H.launch();const c=await H.ctx(b);const p=await c.newPage();
await H.psignin(p,'qa-q71-parenta@example.test');
await p.getByRole('tab',{name:/Choose child QA Q71 Ria/}).waitFor({timeout:40000});await p.getByRole('tab',{name:/Choose child QA Q71 Ria/}).click();await p.waitForTimeout(3000);
await p.getByRole('tab',{name:'Receipts'}).click();await p.waitForTimeout(2000);let t=await H.body(p);console.log('RERUN J5-08:',t.slice(t.indexOf('Receipts'),t.indexOf('Receipts')+120));
const card=t.slice(t.indexOf('COACH FEEDBACK')-30,t.indexOf('COACH FEEDBACK')+200);console.log('RERUN J4-12:',card);
await b.close();

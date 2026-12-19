import * as H from './hl.mjs';
const b=await H.launch();const c=await H.ctx(b);const p=await c.newPage();
await H.psignin(p,'qa-q71-parenta@example.test');
await p.getByRole('tab',{name:/Choose child QA Q71 Ria/}).waitFor({timeout:40000});await p.getByRole('tab',{name:/Choose child QA Q71 Ria/}).click();await p.waitForTimeout(2500);
console.log('before',/new update/.test(await H.body(p)),await p.evaluate(()=>JSON.stringify(Object.entries(localStorage).filter(([k])=>/seen/.test(k)))));
await p.getByRole('button',{name:'Mark as read'}).click();await p.waitForTimeout(3000);
console.log('after',/new update/.test(await H.body(p)),await p.evaluate(()=>JSON.stringify(Object.entries(localStorage).filter(([k])=>/seen/.test(k)))));
const bt=await H.body(p);const i=bt.indexOf('new update');console.log(bt.slice(Math.max(0,i-120),i+120));
await b.close();

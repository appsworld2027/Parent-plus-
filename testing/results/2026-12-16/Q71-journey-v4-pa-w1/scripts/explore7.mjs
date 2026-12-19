import * as H from './hl.mjs';
const b=await H.launch();const c=await H.ctx(b);const p=await c.newPage();
await H.psignin(p,'qa-q71-parenta@example.test');
console.log((await H.body(p)).slice(0,900));
await p.getByRole('tab',{name:/Choose child QA Q71 Ria/}).click();await p.waitForTimeout(1500);console.log('--ria');console.log((await H.body(p)).slice(0,700));
await b.close();

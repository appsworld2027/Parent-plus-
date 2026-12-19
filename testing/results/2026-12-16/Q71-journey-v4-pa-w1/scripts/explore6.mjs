import * as H from './hl.mjs';
const b=await H.launch();const c=await H.ctx(b);const p=await c.newPage();
await H.psignin(p,'qa-q71-parentf@example.test');
await p.getByRole('button',{name:'My family setup'}).click();await p.waitForTimeout(1500);
console.log((await H.body(p)).slice(0,800));await H.els(p);
await b.close();

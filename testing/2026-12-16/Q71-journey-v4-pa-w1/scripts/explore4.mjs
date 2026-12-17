import * as H from './hl.mjs';
const b=await H.launch();const c=await H.ctx(b);const p=await c.newPage();
await H.psignin(p,'qa-q71-parentd@example.test');
console.log((await H.body(p)).slice(0,500));await H.els(p);
await p.getByRole('button',{name:'Add my first child'}).click();await p.waitForTimeout(1500);
console.log('--addchild');console.log((await H.body(p)).slice(0,700));await H.els(p);await H.shot(p,'explore','addchild');
await b.close();

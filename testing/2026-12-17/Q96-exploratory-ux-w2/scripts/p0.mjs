import * as H from './hl.mjs';
const b=await H.launch();const c=await H.ctx(b);const p=await c.newPage();
await p.goto(H.BASE+'/');await p.waitForTimeout(4000);
console.log(await H.body(p));await H.els(p);await H.shot(p,'p0','landing');
await b.close();

import * as H from './hl.mjs';
const b=await H.launch();const c=await H.ctx(b);const p=await c.newPage();
await H.psignin(p,'qa-q84-parenta@example.test');await p.waitForTimeout(3000);
await H.els(p);console.log((await H.body(p)).slice(0,500));await b.close();

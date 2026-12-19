import * as H from './hl.mjs';
const b=await H.launch();const c=await H.ctx(b);const p=await c.newPage();
await H.psignin(p,'qa-q71-parenta@example.test');
await p.getByRole('tab',{name:/Choose child QA Q71 Ria/}).click();await p.waitForTimeout(2500);
console.log((await H.body(p)).slice(0,1600));await H.els(p);await H.shot(p,'explore','ria-home');
await b.close();

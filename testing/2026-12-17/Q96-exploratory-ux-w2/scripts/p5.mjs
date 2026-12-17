import * as H from './ui.mjs';
const b=await H.launch();const c=await H.ctx(b);const p=await c.newPage();
await H.login(p,'qa-q96-tutor@example.test');await p.waitForTimeout(3000);
for(const t of ['Schedule','Students','Fees','Post']){
 await H.tab(p,t);
 console.log('\n=== '+t+':',await H.body(p));await H.els(p);await H.shot(p,'p5',t);}
await b.close();

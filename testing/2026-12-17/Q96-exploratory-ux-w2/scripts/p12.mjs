import * as H from './ui.mjs';
const b=await H.launch();
for(const [em,n,s,a] of [['qa-q96-owner@example.test','Kavita Shah','Dance','Q96 Rhythm Academy'],['qa-q96-ownerb@example.test','Rohit Jain','Music','Q96 Beta Music Academy']]){
 const c=await H.ctx(b);const p=await c.newPage();console.log(em,await H.onboard(p,em,n,s,a));await p.waitForTimeout(4000);console.log((await H.body(p)).slice(0,160));await H.shot(p,'p12',em.slice(8,14));await c.close();}
await b.close();

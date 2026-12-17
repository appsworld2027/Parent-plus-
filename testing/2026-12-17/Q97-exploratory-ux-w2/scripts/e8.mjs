import * as H from './hl.mjs';
const b=await H.launch();const c=await H.ctx(b);const p=await c.newPage();const w=H.watch(p);
const say=async(l,n=1600)=>{console.log('##',l,'|',p.url().replace(H.BASE,''));console.log((await H.body(p)).slice(0,n));await H.shot(p,'E8',l);};
await H.psignin(p,'qa-q97-parenta@example.test');await p.waitForTimeout(8000);
for(const n of ['Week','Together','Explore']){await p.getByRole('tab',{name:'Parent '+n}).click();await p.waitForTimeout(2500);await say(n);}
await p.getByRole('button',{name:'Log a family moment'}).click();await p.waitForTimeout(1500);await say('FAB');
console.log(w.errs,w.bad);await b.close();

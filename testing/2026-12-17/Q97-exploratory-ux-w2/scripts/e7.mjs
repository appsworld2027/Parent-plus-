import * as H from './hl.mjs';
const b=await H.launch();const c=await H.ctx(b);const p=await c.newPage();const w=H.watch(p);
const say=async(l,n=3000,from='')=>{let t=await H.body(p);if(from){const i=t.indexOf(from);if(i>0)t=t.slice(i)}console.log('##',l);console.log(t.slice(0,n));await H.shot(p,'E7',l);};
await H.psignin(p,'qa-q97-parenta@example.test');await p.waitForTimeout(7000);
await p.getByRole('tab',{name:/Choose child QA Q97 Ria/}).click().catch(()=>{});await p.waitForTimeout(2500);
let t=await H.body(p);console.log('FULL HOME:',t.replace(/Q97LONG.*END_OF_LONG/,'[LONG]').slice(0,3800));
for(const n of ['Schedule','Receipts','Updates']){await p.getByRole('button',{name:n,exact:true}).or(p.getByRole('tab',{name:n,exact:true})).first().click().catch(e=>console.log('noclick',n));await p.waitForTimeout(1500);await say('tab-'+n,1500,'From coaches');}
console.log(w.errs);await b.close();

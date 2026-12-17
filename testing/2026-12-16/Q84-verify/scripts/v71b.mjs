import * as H from './hl.mjs';import {load,save,rpc,get,short,signin,uuid} from './lib.mjs';
const s=load();const C=s.coach;const pA=await signin('parentA'),pB=await signin('parentB');await signin('coach');
// sessions: ended today + running now
const now=Date.now();const iso=m=>new Date(now+m*60000).toISOString();
const mk=async(k,b,e)=>{const id=uuid();const r=await rpc('save_class_session',{target_academy:C.academy,target_session:id,target_batch:C.batch,begins_at:b,finishes_at:e,class_room:'Room 1',class_status:'scheduled'},load().coach.token);console.log(k,r.status);return id;};
const ended=await mk('ended',iso(-180),iso(-120));const run=await mk('later',iso(30),iso(90));
const br=await H.launch();const c=await H.ctx(br);const p=await c.newPage();const w=H.watch(p);
await H.psignin(p,'qa-q84-parenta@example.test');
const tab=async n=>{await p.getByRole('tab',{name:new RegExp('Choose child QA Q84 '+n)}).waitFor({timeout:40000});await p.getByRole('tab',{name:new RegExp('Choose child QA Q84 '+n)}).click();await p.waitForTimeout(3500);};
// J9-04/J5-04 double tap on Kabir
await tab('Kabir');await p.getByRole('button',{name:/Pay ₹1,000 by UPI/}).click();await p.waitForTimeout(2500);
const btn=p.getByRole('button',{name:'I have paid'});w.rpc.length=0;
await Promise.all([btn.click().catch(()=>{}),btn.click({force:true,timeout:3000}).catch(()=>{})]);await p.waitForTimeout(4000);
const cl=(await get('fee_payment_claims?select=id,status,invoice_id&invoice_id=eq.'+C.invo.a2,pA.token)).body;
console.log('J5-04 claims',cl.length,w.rpc.filter(x=>/claim_fee_paid/.test(x)));
let t=await H.body(p);console.log(t.slice(t.indexOf('Fees |'),t.indexOf('Fees |')+160));
// signals on Ria tab
await tab('Ria');t=await H.body(p);const j=t.indexOf('Today’s class');console.log('TODAY CLASS:',t.slice(j,j+400));await H.shot(p,'V71-J4-05','today');
const btns=await p.getByRole('button',{name:'Running late'}).count();console.log('running-late buttons',btns);
w.rpc.length=0;await p.getByRole('button',{name:'Running late'}).first().click();await p.waitForTimeout(3500);
console.log('rpc',w.rpc.filter(x=>/signal/.test(x)),'alert=',await H.alerts(p));await H.shot(p,'V71-J4-06','sig1');
await br.close();

import * as H from './hl.mjs';import {load,rpc,get,short,signin,uuid} from './lib.mjs';
const C=load().coach;const pA=await signin('parentA'),pB=await signin('parentB');await signin('coach');
const br=await H.launch();const c=await H.ctx(br);const p=await c.newPage();
await H.psignin(p,'qa-q84-parenta@example.test');
const tab=async n=>{await p.getByRole('tab',{name:new RegExp('Choose child QA Q84 '+n)}).waitFor({timeout:40000});await p.getByRole('tab',{name:new RegExp('Choose child QA Q84 '+n)}).click();await p.waitForTimeout(3500);};
await tab('Ria');let t=await H.body(p);const i=t.indexOf('Fees |');console.log('FEES:',t.slice(i,i+300));
await H.shot(p,'V71-J5-02','fees');
const j=t.indexOf('COACH FEEDBACK');console.log('FEEDBACK:',t.slice(Math.max(0,j-80),j+300));await H.shot(p,'V71-J4-12','feed');
console.log('draft visible?',/QA84DRAFT/.test(t),'meera?',/Meera/.test(t));
// claim
await p.getByRole('button',{name:/Pay ₹600 by UPI/}).click();await p.waitForTimeout(2500);await p.getByRole('button',{name:'I have paid'}).click();await p.waitForTimeout(3500);
const cl=(await get('fee_payment_claims?select=id,status&invoice_id=eq.'+C.invo.a1,C.token)).body;console.log('claims',short(cl));
const cf=await rpc('confirm_upi_claim',{target_academy:C.academy,target_claim:cl[0].id,payment_request:uuid(),received_paise:60000},C.token);console.log('confirm',cf.status,short(cf.body,100));
await p.reload();await tab('Ria');t=await H.body(p);const i2=t.indexOf('Fees |');console.log('FEES after:',t.slice(i2,i2+200));
await p.getByRole('tab',{name:/Receipts/}).click().catch(()=>console.log('no receipts tab by role tab'));await p.waitForTimeout(2500);t=await H.body(p);const k=t.indexOf('Receipts');console.log('RECEIPTS:',t.slice(k,k+200));await H.shot(p,'V71-J5-08','receipts');
// J9-07 proper
const mk=(await get('family_children?select=id,name',pB.token)).body[0].id;
console.log('target',(await rpc('get_fee_payment_target',{target_invoice:C.invo.b1},pA.token)).status,'claim',(await rpc('claim_fee_paid',{target_invoice:C.invo.b1,claim_request:uuid(),claim_note:'x'},pA.token)).status);
const att=await rpc('get_parent_attendance_sessions',{target_child:mk,target_day:'2026-12-17'},pA.token);console.log('att',att.status,short(att.body,60));
const ch=await get('family_children?select=id,name&id=eq.'+mk,pA.token);console.log('child',ch.status,short(ch.body));
const f1=await get('parent_feedback_feed?select=*&limit=50',pA.token);console.log('feed(own)',f1.status,short(f1.body,300));
const f2=await get('parent_feedback_feed?select=*&child_id=eq.'+mk,pA.token);console.log('feed(B child_id)',f2.status,short(f2.body,200));
const lf=await rpc('list_parent_fee_invoices',{},pA.token);console.log('invoices parentA',lf.status,/Meera|27504026/.test(JSON.stringify(lf.body))?'LEAK':'no B data');
await p.goto(H.BASE+'/parent/'+mk);await p.waitForTimeout(4000);t=await H.body(p);console.log('URL Meera leak?',/Meera/.test(t),t.slice(0,120));await H.shot(p,'V71-J9-08','url');
await br.close();

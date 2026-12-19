import {rpc,get,load,save,uuid,short,signin} from './lib.mjs';
await signin('coach');const s=load();const C=s.coach;
const step=async(n,f)=>{const r=await f();console.log(n,r.status,short(r.body,130));return r;};
const T=['2026-12-17T04:30:00.000Z','2026-12-17T05:30:00.000Z'];
await step('mark today',()=>rpc('save_class_attendance_checked',{target_session:C.sess.today,expected_revision:0,expected_context:`${C.batch}|${T[0]}|${T[1]}|scheduled`,marks:[{student_id:C.kids.a1,status:'present'},{student_id:C.kids.a2,status:'absent'}]},C.token));
await step('upi',()=>rpc('set_academy_payment_settings',{target_academy:C.academy,vpa_in:'qa.q119@testbank',payee_in:'QA Q119 Academy'},C.token));
const en=(await get('enrolments?select=id,student_id&academy_id=eq.'+C.academy,C.token)).body;C.enr={};for(const k of ['a1','a2','b1'])C.enr[k]=en.find(e=>e.student_id===C.kids[k])?.id;console.log(C.enr);
C.invo={};
for(const k of ['a1','a2','b1']){const id=uuid();await step('inv '+k,()=>rpc('create_fee_invoice',{target_academy:C.academy,target_invoice:id,target_enrolment:C.enr[k],month_start:'2026-12-01',due_date:'2026-12-20',expected_fee_paise:100000},C.token));C.invo[k]=id;}
await step('part pay a1',()=>rpc('record_manual_fee_payment',{target_academy:C.academy,target_invoice:C.invo.a1,payment_request:uuid(),payment_amount:40000,payment_date:'2026-12-17',payment_method:'cash',payment_reference:'QA97-part'},C.token));
const ann=await step('announce',()=>rpc('post_batch_announcement',{target_batch:C.batch,message:'QA97 Notice: कल कक्षा 10 बजे है. Bring colours & brushes.'},C.token));
save(s);

import {rpc,get,load,save,uuid,short,signin,http} from './lib.mjs';
await signin('coach');const s=load();const C=s.coach;
const st=async(n,f)=>{const r=await f();console.log(n,r.status,short(r.body,110));return r;};
await st('upi',()=>rpc('set_academy_payment_settings',{target_academy:C.academy,vpa_in:'qa.q84@testbank',payee_in:'QA Q84 Academy'},C.token));
const en=(await get('enrolments?select=id,student_id&academy_id=eq.'+C.academy,C.token)).body;C.enr={};for(const k of ['a1','a2','b1'])C.enr[k]=en.find(e=>e.student_id===C.kids[k])?.id;
C.invo={};
for(const k of ['a1','a2','b1']){const id=uuid();await st('inv '+k,()=>rpc('create_fee_invoice',{target_academy:C.academy,target_invoice:id,target_enrolment:C.enr[k],month_start:'2026-12-01',due_date:'2026-12-20',expected_fee_paise:100000},C.token));C.invo[k]=id;}
await st('part',()=>rpc('record_manual_fee_payment',{target_academy:C.academy,target_invoice:C.invo.a1,payment_request:uuid(),payment_amount:40000,payment_date:'2026-12-17',payment_method:'cash',payment_reference:'QA84-part'},C.token));
C.o={};
const obs=async(k,kid,text,status)=>{const id=uuid();const r=await st('obs '+k,()=>rpc('save_observation',{target_academy:C.academy,target_observation:id,expected_revision:0,target_batch:C.batch,target_session:null,audience_kind:'student',recipient_ids:[C.kids[kid]],note_text:text,desired_status:status},C.token));C.o[k]={id,rev:r.body?.revision??1,kid};};
await obs('pubA1','a1','QA84PUBLISHED Ria worked on shading','recorded');
await obs('pubB1','b1','QA84PUBLISHED Meera note','recorded');
await obs('draftA1','a1','QA84DRAFT secret','draft');
for(const k of ['pubA1','pubB1'])await st('queue '+k,()=>rpc('queue_parent_feedback',{target_academy:C.academy,target_observation:C.o[k].id,expected_revision:C.o[k].rev,target_request:uuid(),selected_students:[C.kids[C.o[k].kid]],selected_media:[]},C.token));
save(s);

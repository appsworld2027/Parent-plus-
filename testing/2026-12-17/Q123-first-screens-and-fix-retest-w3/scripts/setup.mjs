import {rpc,get,load,save,uuid,short,signin,http} from './lib.mjs';
for(const n of ['owner','coach','parent']){const x=await signin(n);console.log(n,x.uid.slice(0,8));}
const s=load();const O=s.owner;
let r=await rpc('create_academy',{academy_name:'QA-Q123 Academy',owner_name:'QA Q123 Owner'},O.token);console.log('academy',r.status,short(r.body));
O.academy=typeof r.body==='string'?r.body:(r.body?.id??r.body);
const b=uuid();r=await http('/rest/v1/batches',{body:{id:b,academy_id:O.academy,name:'QA Q123 Maths',room:'Room 1',monthly_fee_paise:150000},token:O.token,headers:{Prefer:'return=minimal'}});console.log('batch',r.status);O.batch=b;
const st=uuid();r=await rpc('save_student_profile',{target_academy:O.academy,target_student:st,student_name:'QA Q123 Aarav',age_years:9,guardian_name:'QA Guardian',guardian_email:null,guardian_phone:'9000000001',batch_ids:[b],student_level:'unassessed'},O.token);console.log('student',r.status,short(r.body,80));O.kid=st;
r=await rpc('set_academy_payment_settings',{target_academy:O.academy,vpa_in:'qa.q123@testbank',payee_in:'QA Q123 Academy'},O.token);console.log('upi',r.status,short(r.body));
r=await rpc('save_student_safety_note',{target_student:st,note_text:'Peanut allergy (fictional test note)'},O.token);console.log('safety',r.status,short(r.body));
// coach staff
r=await rpc('create_coach_invite',{target_academy:O.academy,batch_id_in:b,profile_in:null,email_in:null},O.token);console.log('coach invite',r.status,short(r.body,60));
const tok=typeof r.body==='string'?r.body:(r.body?.token??JSON.stringify(r.body));
const C=s.coach;r=await rpc('accept_coach_invite',{invite_token:tok},C.token);console.log('accept',r.status,short(r.body,120));
// parent link
r=await rpc('issue_parent_link_invite',{target_academy:O.academy,target_student:st,guardian_email:s.parent.email},O.token);console.log('pinvite',r.status,typeof r.body);
const P=s.parent;r=await rpc('claim_parent_link',{invite_code:r.body,target_child:null},P.token);console.log('claim(null child)',r.status,short(r.body,120));
save(s);

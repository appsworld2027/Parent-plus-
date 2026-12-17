import {rpc,get,load,save,uuid,short,http} from './lib.mjs';
const s=load();const O=s.owner,C=s.coach,A=s.admin,P=s.parent,P2=s.parent2;
let r=await rpc('create_academy',{academy_name:'QA-Q125 Academy',owner_name:'QA Q125 Owner'},O.token);console.log('academy',r.status,short(r.body));
O.academy=typeof r.body==='string'?r.body:(r.body?.id??r.body);
const mk=async(name,fee)=>{const b=uuid();const x=await http('/rest/v1/batches',{body:{id:b,academy_id:O.academy,name,room:'Room 1',monthly_fee_paise:fee},token:O.token,headers:{Prefer:'return=minimal'}});console.log('batch',name,x.status);return b;};
O.batchA=await mk('QA Q125 Maths',150000);O.batchB=await mk('QA Q125 Drawing',120000);
const kid=async(nm,g,b,ph)=>{const st=uuid();const x=await rpc('save_student_profile',{target_academy:O.academy,target_student:st,student_name:nm,age_years:9,guardian_name:g,guardian_email:null,guardian_phone:ph,batch_ids:[b],student_level:'unassessed'},O.token);console.log('student',nm,x.status,short(x.body,60));return st;};
O.kidA=await kid('QA Q125 Aarav','QA Guardian One',O.batchA,'9000000011');
O.kidB=await kid('QA Q125 Diya','QA Guardian Two',O.batchB,'9000000012');
r=await rpc('set_academy_payment_settings',{target_academy:O.academy,vpa_in:'qa.q125@testbank',payee_in:'QA Q125 Academy'},O.token);console.log('upi',r.status,short(r.body));
// coach staff
r=await rpc('grant_staff_role',{target_academy:O.academy,email_in:C.email,role_in:'coach',batches_in:[O.batchA]},O.token);console.log('grant coach',r.status,short(r.body));
r=await rpc('grant_staff_role',{target_academy:O.academy,email_in:A.email,role_in:'admin',batches_in:[]},O.token);console.log('grant admin',r.status,short(r.body));
// parent families + link
const fam=async(Q,nm,ch)=>{const f=uuid(),c=uuid();let x=await http('/rest/v1/parent_families?on_conflict=owner_id',{body:{id:f,owner_id:Q.uid,parent_name:nm,name:'QA-Q125-'+nm,timezone:'Asia/Kolkata'},token:Q.token,headers:{Prefer:'return=minimal,resolution=ignore-duplicates'}});console.log('fam',x.status);
 const fid=(await get('parent_families?select=id&owner_id=eq.'+Q.uid,Q.token)).body[0].id;
 x=await http('/rest/v1/family_children',{body:{id:c,family_id:fid,name:ch,born_on:'2017-05-05',color:'sky'},token:Q.token,headers:{Prefer:'return=minimal'}});console.log('child',x.status);Q.child=c;Q.fam=fid;};
await fam(P,'QA Parent One','QA Q125 Aarav');await fam(P2,'QA Parent Two','QA Q125 Diya');
for(const [Q,k] of [[P,O.kidA],[P2,O.kidB]]){const inv=await rpc('issue_parent_link_invite',{target_academy:O.academy,target_student:k,guardian_email:Q.email},O.token);
 const x=await rpc('claim_parent_link',{invite_code:inv.body,target_child:Q.child},Q.token);console.log('claim',x.status,short(x.body,150));}
save(s);

import {load,save,rpc,http,get,short} from './lib.mjs';
import crypto from 'node:crypto';
const s=load();const sh=(l,r)=>console.log(l,r.status,short(r.body,160));
// persona for flagCoach and ownerA (flag-off) 
for(const k of ['flagCoach','ownerA']) sh('persona '+k,await rpc('coach_persona_save',{patch:{displayName:'QA Q80 '+k,primary:'maths'}},s[k].token));
// staff grants
sh('grantAdmin',await rpc('grant_staff_role',{target_academy:s.ownerA.academy,email_in:s.adminStaff.email,role_in:'admin',batches_in:[]},s.ownerA.token));
sh('grantCoach',await rpc('grant_staff_role',{target_academy:s.ownerA.academy,email_in:s.coachStaff.email,role_in:'coach',batches_in:[s.ownerA.batch]},s.ownerA.token));
sh('liststaff',await rpc('list_staff',{target_academy:s.ownerA.academy},s.ownerA.token));
// parent link
const inv=await rpc('issue_parent_link_invite',{target_academy:s.ownerA.academy,target_student:s.ownerA.student,guardian_email:s.parentA.email},s.ownerA.token);sh('invite',{status:inv.status,body:'..'});
const fam=crypto.randomUUID(),child=crypto.randomUUID();
sh('fam',await http('/rest/v1/parent_families?on_conflict=owner_id',{body:{id:fam,owner_id:s.parentA.uid,parent_name:'QA Parent',name:'QA-Q80-Family',timezone:'Asia/Kolkata'},token:s.parentA.token,headers:{Prefer:'return=minimal,resolution=ignore-duplicates'}}));
sh('child',await http('/rest/v1/family_children',{body:{id:child,family_id:fam,name:'QA Q80 Child',born_on:'2018-05-05',color:'sky'},token:s.parentA.token,headers:{Prefer:'return=minimal'}}));
const cl=await rpc('claim_parent_link',{invite_code:inv.body,target_child:child},s.parentA.token);sh('claim',{status:cl.status,body:'..'});
sh('approve',await rpc('review_parent_connection_request',{target_request:cl.body,approve:true},s.ownerA.token));
s.parentA.family=fam;s.parentA.child=child;
// invoice
const en=await get('enrolments?select=id&student_id=eq.'+s.ownerA.student,s.ownerA.token);s.ownerA.enrolment=en.body[0].id;
const iv=crypto.randomUUID();
sh('invoice',await rpc('create_fee_invoice',{target_academy:s.ownerA.academy,target_invoice:iv,target_enrolment:s.ownerA.enrolment,month_start:'2026-12-01',due_date:'2026-12-20',expected_fee_paise:100000},s.ownerA.token));s.ownerA.invoice=iv;
sh('pay',await rpc('set_academy_payment_settings',{target_academy:s.ownerA.academy,vpa_in:'qaq80@okbank',payee_in:'QA Q80 Payee'},s.ownerA.token));
save(s);

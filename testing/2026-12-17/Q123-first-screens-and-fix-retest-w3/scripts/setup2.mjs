import {rpc,get,load,save,uuid,short,signin,http} from './lib.mjs';
const s=load();const O=s.owner,P=s.parent;
const fam=uuid(),child=uuid();
let r=await http('/rest/v1/parent_families?on_conflict=owner_id',{body:{id:fam,owner_id:P.uid,parent_name:'QA Parent',name:'QA-Q123-Family',timezone:'Asia/Kolkata'},token:P.token,headers:{Prefer:'return=minimal,resolution=ignore-duplicates'}});console.log('fam',r.status);
const f=(await get('parent_families?select=id&owner_id=eq.'+P.uid,P.token)).body[0].id;
r=await http('/rest/v1/family_children',{body:{id:child,family_id:f,name:'QA Q123 Aarav',born_on:'2017-05-05',color:'sky'},token:P.token,headers:{Prefer:'return=minimal'}});console.log('child',r.status);P.child=child;
const inv=await rpc('issue_parent_link_invite',{target_academy:O.academy,target_student:O.kid,guardian_email:P.email},O.token);
r=await rpc('claim_parent_link',{invite_code:inv.body,target_child:child},P.token);console.log('claim',r.status,short(r.body,150));
// invoices via RPC for retest baselines: enrolment
const en=(await get('enrolments?select=id,student_id&academy_id=eq.'+O.academy,O.token)).body;O.enr=en[0]?.id;console.log('enr',O.enr);
save(s);

import {load,save,rpc,http,get} from './lib.mjs';
import crypto from 'node:crypto';
const s=load();
for(const k of ['ownerA','ownerB','flagCoach']){
  const st=crypto.randomUUID();
  const rs=await rpc('save_student_profile',{target_academy:s[k].academy,target_student:st,student_name:'QA Q79 Child '+k,age_years:8,guardian_name:'QA Guardian '+k,guardian_email:null,guardian_phone:'9000000001',batch_ids:[s[k].batch],student_level:'unassessed'},s[k].token);
  console.log('student',k,rs.status,JSON.stringify(rs.body).slice(0,200));s[k].student=st;
  const inv=await rpc('issue_parent_link_invite',{target_academy:s[k].academy,target_student:st},s[k].token);
  console.log('invite',k,inv.status,JSON.stringify(inv.body).slice(0,300));
  s[k].invite=inv.body;
}
save(s);
const en=await get('enrolments?select=id,student_id,batch_id&academy_id=eq.'+s.ownerA.academy,s.ownerA.token);console.log(JSON.stringify(en.body).slice(0,300));

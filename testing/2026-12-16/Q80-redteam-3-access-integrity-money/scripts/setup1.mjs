import {signin,load,save,rpc,http,get} from './lib.mjs';
import crypto from 'node:crypto';
for(const n of ['ownerA','ownerB','adminStaff','coachStaff','parentA','flagCoach','coachC']){const s=await signin(n);console.log(n,s.uid.slice(0,8));}
const s=load();
for(const k of ['ownerA','ownerB','flagCoach','coachC']){
  const r=await rpc('create_academy',{academy_name:'QA-Q80-Academy-'+k,owner_name:'QA Q80 '+k},s[k].token);
  s[k].academy=typeof r.body==='string'?r.body:(r.body?.id??r.body);console.log(k,'acad',r.status,JSON.stringify(r.body).slice(0,80));
  const b=crypto.randomUUID();
  const rb=await http('/rest/v1/batches',{body:{id:b,academy_id:s[k].academy,name:'QA Q80 Batch '+k,room:'R1',monthly_fee_paise:100000,capacity:2},token:s[k].token,headers:{Prefer:'return=minimal'}});
  console.log('batch',rb.status,JSON.stringify(rb.body).slice(0,100));s[k].batch=b;
  const st=crypto.randomUUID();
  const rs=await rpc('save_student_profile',{target_academy:s[k].academy,target_student:st,student_name:'QA Q80 Child '+k,age_years:8,guardian_name:'QA Guardian '+k,guardian_email:null,guardian_phone:'9000000001',batch_ids:[b],student_level:'unassessed'},s[k].token);
  console.log('student',rs.status,JSON.stringify(rs.body).slice(0,100));s[k].student=st;
}
save(s);

import {load,save,rpc,http,get} from './lib.mjs';
import crypto from 'node:crypto';
const s=load();
for(const [k,nm] of [['ownerA','QA-Q79-AcademyA'],['ownerB','QA-Q79-AcademyB'],['flagCoach','QA-Q79-FlagAcademy']]){
  const r=await rpc('create_academy',{academy_name:nm,owner_name:'QA Q79 '+k},s[k].token);
  console.log(k,r.status,JSON.stringify(r.body).slice(0,200));
  s[k].academy=typeof r.body==='string'?r.body:(r.body?.id??r.body);
  const b=crypto.randomUUID();
  const rb=await http('/rest/v1/batches',{body:{id:b,academy_id:s[k].academy,name:'QA Q79 Batch '+k,room:'R1',monthly_fee_paise:100000},token:s[k].token,headers:{Prefer:'return=minimal'}});
  console.log('batch',rb.status,JSON.stringify(rb.body).slice(0,200));s[k].batch=b;
  const st=crypto.randomUUID();
  const rs=await rpc('save_student_profile',{target_academy:s[k].academy,target_student:st,student_name:'QA Q79 Child '+k,age_years:8,guardian_name:'QA Guardian '+k,guardian_email:null,guardian_phone:'9000000001',batch_ids:[b],student_level:null},s[k].token);
  console.log('student',rs.status,JSON.stringify(rs.body).slice(0,300));s[k].student=st;
}
save(s);

import {signin,load,save,rpc,http} from './lib.mjs';
import crypto from 'node:crypto';
for(const n of ['ownerA','ownerB','parentA','parentB','staffC','flagcoach','anyUser'])await signin(n);
const s=load();
for(const k of ['ownerA','ownerB','flagcoach']){
  const r=await rpc('create_academy',{academy_name:'QA-Q83-'+k,owner_name:'QA Q83 '+k},s[k].token);
  s[k].academy=r.body;console.log(k,r.status,JSON.stringify(r.body).slice(0,60));
  const b=crypto.randomUUID();
  const rb=await http('/rest/v1/batches',{body:{id:b,academy_id:s[k].academy,name:'QA Q83 Batch '+k,room:'R1',monthly_fee_paise:100000,capacity:2},token:s[k].token,headers:{Prefer:'return=minimal'}});
  console.log('batch',rb.status);s[k].batch=b;
  const st=crypto.randomUUID();
  const rs=await rpc('save_student_profile',{target_academy:s[k].academy,target_student:st,student_name:'QA Q83 Child '+k,age_years:8,guardian_name:'QA Guardian '+k,guardian_email:null,guardian_phone:'9000000083',batch_ids:[b],student_level:'unassessed'},s[k].token);
  console.log('student',rs.status,JSON.stringify(rs.body).slice(0,80));s[k].student=st;
}
save(s);

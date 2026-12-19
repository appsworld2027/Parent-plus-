import {load,save,rpc,http} from './lib.mjs';
import crypto from 'node:crypto';
const s=load();
for(const k of ['ownerA','ownerB','flagcoach']){
  const r=await rpc('create_academy',{academy_name:'QA-Q83-'+k+'-2',owner_name:'QA Q83 '+k},s[k].token);
  s[k].academy=r.body.id??s[k].academy;
  // use the first academy id retained? create again returns maybe same
  const b=crypto.randomUUID();
  const rb=await http('/rest/v1/batches',{body:{id:b,academy_id:s[k].academy,name:'QA Q83 Batch '+k,room:'R1',monthly_fee_paise:100000,capacity:2},token:s[k].token,headers:{Prefer:'return=minimal'}});
  s[k].batch=b;
  const st=crypto.randomUUID();
  const rs=await rpc('save_student_profile',{target_academy:s[k].academy,target_student:st,student_name:'QA Q83 Child '+k,age_years:8,guardian_name:'QA Guardian '+k,guardian_email:null,guardian_phone:'9000000083',batch_ids:[b],student_level:'unassessed'},s[k].token);
  console.log(k,s[k].academy,r.status,'batch',rb.status,'student',rs.status,JSON.stringify(rs.body).slice(0,80));s[k].student=st;
}
save(s);

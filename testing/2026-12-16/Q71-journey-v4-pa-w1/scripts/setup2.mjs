import {signin,rpc,http,get,load,save,uuid,short} from './lib.mjs';
const d=await signin('parentD');const s=load();const c=s.coach;
await signin('coach');const s2=load();Object.assign(s2.coach,c);save(s2);
const s3=load();const C=s3.coach;
const extra={e1:'QA Q71 Expired',e2:'QA Q71 WrongGuardian',e3:'QA Q71 Reuse'};
for(const [k,nm] of Object.entries(extra)){const id=uuid();const r=await rpc('save_student_profile',{target_academy:C.academy,target_student:id,student_name:nm,age_years:9,guardian_name:'QA G',guardian_email:null,guardian_phone:'9000000001',batch_ids:[C.batch],student_level:'unassessed'},C.token);console.log(k,r.status);C.kids[k]=id;}
const em=n=>`qa-q71-${n}@example.test`;
C.inv={};
const iss=async(k,kid,email)=>{const r=await rpc('issue_parent_link_invite',{target_academy:C.academy,target_student:C.kids[kid],guardian_email:email},C.token);console.log('invite',k,r.status,short(r.body,40));C.inv[k]=r.body;};
await iss('c1_d','c1',em('parentd'));
await iss('a1_a','a1',em('parenta'));
await iss('a2_a','a2',em('parenta'));
await iss('b1_b','b1',em('parentb'));
await iss('e1_d','e1',em('parentd'));   // to be expired by SQL
await iss('e2_c','e2',em('parentc'));   // guardian C; D tries it
await iss('e3_d','e3',em('parentd'));   // reuse test
save(s3);

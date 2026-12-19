import {signin,rpc,http,get,load,save,uuid,short} from './lib.mjs';
const s0=load();
for(const n of ['coach','parentA','parentB','parentC']){const x=await signin(n);console.log(n,x.uid.slice(0,8));}
const s=load();const c=s.coach;
let r=await rpc('create_academy',{academy_name:'QA-Q71 Academy',owner_name:'QA Q71 Coach'},c.token);console.log('academy',r.status,short(r.body));
c.academy=typeof r.body==='string'?r.body:(r.body?.id??r.body);
const b=uuid();r=await http('/rest/v1/batches',{body:{id:b,academy_id:c.academy,name:'QA Q71 Drawing Batch',room:'Room 1',monthly_fee_paise:100000},token:c.token,headers:{Prefer:'return=minimal'}});console.log('batch',r.status,short(r.body));c.batch=b;
const kids={a1:['QA Q71 Ria',9,'parentA'],a2:['QA Q71 Kabir',7,'parentA'],b1:['QA Q71 Meera',8,'parentB'],c1:['QA Q71 Zed',10,'parentC']};
c.kids={};
for(const [k,[nm,age,p]] of Object.entries(kids)){const id=uuid();r=await rpc('save_student_profile',{target_academy:c.academy,target_student:id,student_name:nm,age_years:age,guardian_name:'QA Guardian '+p,guardian_email:null,guardian_phone:'9000000001',batch_ids:[b],student_level:'unassessed'},c.token);console.log('student',k,r.status,short(r.body,120));c.kids[k]=id;}
save(s);

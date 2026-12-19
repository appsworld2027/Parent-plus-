import {signin,rpc,http,get,load,save,uuid,short} from './lib.mjs';
for(const n of ['coach','parentA','parentB','parentC','parentD']){const x=await signin(n);console.log(n,x.uid.slice(0,8));}
const s=load();const c=s.coach;
let r=await rpc('create_academy',{academy_name:'QA-Q119 Academy',owner_name:'QA Q119 Coach'},c.token);console.log('academy',r.status,short(r.body));
c.academy=typeof r.body==='string'?r.body:(r.body?.id??r.body);
const b=uuid();r=await http('/rest/v1/batches',{body:{id:b,academy_id:c.academy,name:'QA Q119 Drawing Batch',room:'Room 1',monthly_fee_paise:100000},token:c.token,headers:{Prefer:'return=minimal'}});console.log('batch',r.status);c.batch=b;
const kids={a1:['QA Q119 Ria',9],a2:['QA Q119 Kabir',7],b1:['QA Q119 Meera',8],c1:['QA Q119 Zed',10],d1:['QA Q119 Dev',11],d2:['QA Q119 Revoked',9],d3:['QA Q119 Expired',9]};
c.kids={};
for(const [k,[nm,age]] of Object.entries(kids)){const id=uuid();r=await rpc('save_student_profile',{target_academy:c.academy,target_student:id,student_name:nm,age_years:age,guardian_name:'QA Guardian',guardian_email:null,guardian_phone:'9000000001',batch_ids:[b],student_level:'unassessed'},c.token);console.log(k,r.status,short(r.body,80));c.kids[k]=id;}
const em=n=>`qa-q119-${n}@example.test`;c.inv={};
const iss=async(k,kid,email)=>{const r=await rpc('issue_parent_link_invite',{target_academy:c.academy,target_student:c.kids[kid],guardian_email:email},c.token);console.log('invite',k,r.status,typeof r.body==='string'?r.body.length:short(r.body));c.inv[k]=r.body;};
await iss('a1','a1',em('parenta'));await iss('a2','a2',em('parenta'));await iss('b1','b1',em('parentb'));
await iss('c1','c1',em('parentc'));await iss('d2','d2',em('parentd'));await iss('d3','d3',em('parentd'));
// supersede test: second invite for c1
c.inv.c1_second=(await rpc('issue_parent_link_invite',{target_academy:c.academy,target_student:c.kids.c1,guardian_email:em('parentc')},c.token)).body;
save(s);

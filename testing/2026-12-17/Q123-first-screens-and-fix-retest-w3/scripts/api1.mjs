import {rpc,get,load,save,uuid,short,http,KEY,URL_} from './lib.mjs';const s=load();const O=s.owner,P=s.parent,C=s.coach;
const ev=async(n,f)=>{const r=await f();console.log(n,'=>',r.status,short(r.body,200));return r;};
// 6324 voice-retention
await ev('6324 anon',()=>http('/functions/v1/voice-retention',{body:{}}));
await ev('6324 parent jwt',()=>http('/functions/v1/voice-retention',{body:{},token:P.token}));
await ev('6324 coach jwt',()=>http('/functions/v1/voice-retention',{body:{},token:O.token}));
// 6325 fee 0
await ev('6325 fee0',()=>rpc('set_fee_plan',{target_academy:O.academy,target_batch:O.batch,new_fee_paise:0,from_day:'2027-01-01',plan_request:uuid()},O.token));
await ev('6325 neg',()=>rpc('set_fee_plan',{target_academy:O.academy,target_batch:O.batch,new_fee_paise:-100,from_day:'2027-02-01',plan_request:uuid()},O.token));
// 6349 batch fee
const b2=uuid();await ev('6349 batch fee 99999999 (paise 9999999900)',()=>http('/rest/v1/batches',{body:{id:b2,academy_id:O.academy,name:'QA Q123 BigFee',room:'R2',monthly_fee_paise:9999999900},token:O.token,headers:{Prefer:'return=minimal'}}));
const b3=uuid();await ev('6349 batch fee 99999999 rupees as paise 99999999',()=>http('/rest/v1/batches',{body:{id:b3,academy_id:O.academy,name:'QA Q123 BigFee2',room:'R2',monthly_fee_paise:99999999},token:O.token,headers:{Prefer:'return=minimal'}}));
const b4=uuid();await ev('6349 negative',()=>http('/rest/v1/batches',{body:{id:b4,academy_id:O.academy,name:'QA Q123 NegFee',room:'R2',monthly_fee_paise:-5},token:O.token,headers:{Prefer:'return=minimal'}}));
// 6332 unicode names
const variants={rtl:'\u202EAarav QA',zwsp:'Aar\u200Bav QA',zwj:'Aar\u200Dav QA',cyr:'\u0410arav QA',full:'\uFF21arav QA'};
for(const [k,v] of Object.entries(variants)){const id=uuid();const r=await rpc('save_student_profile',{target_academy:O.academy,target_student:id,student_name:v,age_years:9,guardian_name:'QA Guardian',guardian_email:null,guardian_phone:'9000000002',batch_ids:[O.batch],student_level:'unassessed'},O.token);
 const g=await get('students?select=name&id=eq.'+id,O.token);console.log('6332',k,r.status,short(r.body,80),'stored:',JSON.stringify(g.body?.[0]?.name));}

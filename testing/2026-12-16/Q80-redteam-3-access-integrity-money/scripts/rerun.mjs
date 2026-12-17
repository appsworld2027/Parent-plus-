import crypto from 'node:crypto';
import {load,rpc,get,http} from './lib.mjs';
const s=load();const A=s.ownerA,t=A.token;
const id=crypto.randomUUID();await http('/rest/v1/batches',{body:{id,academy_id:A.academy,name:'QA Q80 Cap Roster 2',room:'R3',monthly_fee_paise:1000,capacity:2},token:t,headers:{Prefer:'return=minimal'}});
const sids=[];for(let i=0;i<4;i++){const sid=crypto.randomUUID();await rpc('save_student_profile',{target_academy:A.academy,target_student:sid,student_name:'Rerun Kid'+i,age_years:9,guardian_name:'G',guardian_email:null,guardian_phone:'988880000'+i,batch_ids:[],student_level:'unassessed'},t);sids.push(sid);}
const rs=[];for(const sid of sids)rs.push((await rpc('add_batch_students',{target_academy:A.academy,target_batch:id,student_ids:[sid]},t)).status);
console.log('sequential adds',rs,(await get('enrolments?select=id&batch_id=eq.'+id+'&ends_on=is.null',t)).body.length);

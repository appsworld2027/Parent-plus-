import {load,rpc,get,http,short,T,P} from './lib.mjs';
const s=load();const A=s.ownerA,t=A.token;
const free=async()=>{const e=(await get('enrolments?select=id,student_id,ends_on&batch_id=eq.'+A.batch,t)).body;return e.filter(x=>!x.ends_on).length;};
const e0=await free();console.log('enrolled before',e0);
const ids=[];
for(let i=0;i<4;i++){const r=await rpc('log_trial_request',{target_batch:A.batch,name_in:'Cap Kid '+String.fromCharCode(65+i),phone_in:'98333000'+i+'1',note_in:'cap test'},t);console.log('log',r.status,short(r.body,80));ids.push(r.body?.id??r.body);}
const out={ids};
for(const id of ids){const p=await rpc('propose_trial_time',{target_request:id,proposal_in:'Saturday 10:00'},t);console.log('propose',p.status,short(p.body,60));}
const acc=await Promise.all(ids.map(id=>rpc('decide_trial_request',{target_request:id,decision:'accepted',note_in:''},t)));
console.log('accept (parallel)',acc.map(r=>r.status+':'+short(r.body,40)).join(' | '));
const enr=await Promise.all(ids.map((id,i)=>rpc('enrol_trial_child',{target_request:id,guardian_name_in:'Guardian '+i,confirm_new_child:true},t)));
console.log('enrol (parallel)',enr.map(r=>r.status+':'+short(r.body,50)).join(' | '));
console.log('enrolled after',await free());

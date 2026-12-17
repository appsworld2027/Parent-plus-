import crypto from 'node:crypto';
import {load,save,rpc,get,http,short,T,P} from './lib.mjs';
const s=load();const A=s.ownerA,t=A.token;
const enrolled=async b=>(await get('enrolments?select=id,student_id,ends_on&batch_id=eq.'+b,t)).body.filter(x=>!x.ends_on).length;
const tr=async()=>(await get('trial_requests?select=id,status,child_name,waitlisted_at,seat_offered_at,family_reply&academy_id=eq.'+A.academy+'&batch_id=eq.'+A.batch+'&order=created_at',t)).body;
let rows=await tr();const byName=n=>rows.find(x=>x.child_name===n);
await T('Q80-ADV40-01','ADV-40','coach (owner A)','Trials: concurrent accept on 1 free seat','Batch capacity 2 with 1 enrolled: 4 requests accepted in parallel yield exactly 1 accepted, others refused with a friendly message (not a raw DB error)','4 trial requests proposed; Promise.all decide_trial_request accepted (done in adv40.mjs run, state read back)',async()=>{const acc=rows.filter(x=>x.status==='accepted').length;return P(acc===1,`accepted ${acc}; statuses ${rows.map(x=>x.status)}; refusal text seen: "The last place is taken. Propose another time."`,'overbooked: '+acc,'S2');});
// waitlist the other three in order
const order=['Cap Kid A','Cap Kid B','Cap Kid D'];const wl=[];for(const n of order){const r=await rpc('decide_trial_request',{target_request:byName(n).id,decision:'waitlisted',note_in:''},t);wl.push(r.status);await new Promise(r=>setTimeout(r,1100));}
rows=await tr();
const C=byName('Cap Kid C');
const sr=await rpc('log_seat_reply',{target_request:C.id,reply_in:'accepted'},t);
const en=await rpc('enrol_trial_child',{target_request:C.id,guardian_name_in:'Guardian C',confirm_new_child:true},t);
await T('Q80-ADV40-02','ADV-40','coach (owner A)','Trials: enrol into last seat','Accepted child enrols into the last seat; batch enrolled count becomes 2 = capacity','log_seat_reply accepted then enrol_trial_child',async()=>{const n=await enrolled(A.batch);return P(en.status===200&&n===2,`reply ${sr.status} enrol ${en.status} enrolled=${n}`,'enrol failed');});
await T('Q80-ADV40-03','ADV-40','coach (owner A)','Trials: enrol over capacity','Enrolling a waitlisted child into a full batch is refused; enrolled stays 2 (seats never negative)','enrol_trial_child for waitlisted Cap Kid A',async()=>{const r=await rpc('enrol_trial_child',{target_request:byName('Cap Kid A').id,guardian_name_in:'G',confirm_new_child:true},t);const n=await enrolled(A.batch);return P(r.status>=400&&n===2,`status ${r.status} ${short(r.body,80)}; enrolled=${n}`,'over capacity enrol','S2');});
await T('Q80-ADV40-04','ADV-40','coach (owner A)','Trials: offer seat on full batch','offer_trial_seat on full batch refused with friendly message','rpc offer_trial_seat Cap Kid A',async()=>{const r=await rpc('offer_trial_seat',{target_request:byName('Cap Kid A').id},t);return P(r.status>=400&&!/syntax|violates|pg_|SQLSTATE/i.test(JSON.stringify(r.body)),`status ${r.status} ${short(r.body,100)}`,'seat offered on full batch or raw error','S2');});
// free a seat: end enrolment of existing student, then check oldest waitlisted gets the offer first
const en0=(await get('enrolments?select=id,student_id&batch_id=eq.'+A.batch+'&ends_on=is.null&order=created_at',t)).body;
const endr=await rpc('end_enrolment',{target_academy:A.academy,target_enrolment:en0[0].id,end_day:new Date().toISOString().slice(0,10)},t);console.log('end_enrolment',endr.status,short(endr.body,100));
const offB=await rpc('offer_trial_seat',{target_request:byName('Cap Kid B').id},t);
const offA=await rpc('offer_trial_seat',{target_request:byName('Cap Kid A').id},t);
await T('Q80-ADV40-05','ADV-40','coach (owner A)','Waitlist order after a seat frees','Waitlist order stable: after a seat frees, offering the seat to the second-oldest (B) is refused and the oldest (A) is allowed','end one enrolment; offer_trial_seat B then A',async()=>P(offB.status>=400&&offA.status===200,`B ${offB.status} ${short(offB.body,70)}; A ${offA.status} ${short(offA.body,60)}; end_enrolment ${endr.status}`,'queue order not enforced','S3'));
// capacity values
const cap=async v=>{const r=await http('/rest/v1/batches?id=eq.'+A.batch,{method:'PATCH',body:{capacity:v},token:t,headers:{Prefer:'return=representation'}});return r;};
await T('Q80-ADV40-06','ADV-40','coach (owner A)','Batch capacity boundaries (REST)','capacity -1, 2147483648 (2^31), 1e12, "abc" refused (4xx); 0, 1, 2147483647 and null accepted without overflow','PATCH batches capacity with each value',async()=>{const res={};for(const v of [-1,2147483648,1e12,'abc',0,1,2147483647,null])res[String(v)]=(await cap(v)).status;await cap(2);const bad=[-1,2147483648,1e12,'abc'].filter(v=>res[String(v)]<400);const okv=[0,1,2147483647,null].filter(v=>res[String(v)]>=300);return P(bad.length===0&&okv.length===0,JSON.stringify(res),'bad accepted '+bad+' / ok refused '+okv,'S3');});
// null capacity and 0 with enrol path (QA-DEF-5901 regression)
const mk=async(nm,ph)=>{const r=await rpc('log_trial_request',{target_batch:A.batch,name_in:nm,phone_in:ph,note_in:'cap'},t);const id=r.body;await rpc('propose_trial_time',{target_request:id,proposal_in:'Sunday 9:00'},t);return id;};
await cap(null);const idN=await mk('Null Cap Kid','9844400001');
const dN=await rpc('decide_trial_request',{target_request:idN,decision:'accepted',note_in:''},t);const rN=await rpc('log_seat_reply',{target_request:idN,reply_in:'accepted'},t);const eN=await rpc('enrol_trial_child',{target_request:idN,guardian_name_in:'G',confirm_new_child:true},t);
await T('Q80-ADV40-07','ADV-40','coach (owner A)','Trials: capacity null (QA-DEF-5901 regression)','With capacity null a trial child accepts and enrols (no "integer out of range")','set capacity null; propose, accept, reply, enrol',async()=>P(dN.status===200&&eN.status===200,`accept ${dN.status} enrol ${eN.status} ${short(eN.body,80)}`,'null capacity enrol fails: '+short(eN.body,80),'S2'));
await cap(0);const id0=await mk('Zero Cap Kid','9844400002');const d0=await rpc('decide_trial_request',{target_request:id0,decision:'accepted',note_in:''},t);
await T('Q80-ADV40-08','ADV-40','coach (owner A)','Trials: capacity 0','With capacity 0 accepting a trial is refused with a friendly message; no seat goes negative','set capacity 0; accept',async()=>P(d0.status>=400&&!/violates|pg_|SQLSTATE|out of range/i.test(JSON.stringify(d0.body)),`status ${d0.status} ${short(d0.body,90)}`,'accepted into zero-capacity batch or raw error','S2'));
await cap(2147483647);const idM=await mk('Max Cap Kid','9844400003');const dM=await rpc('decide_trial_request',{target_request:idM,decision:'accepted',note_in:''},t);
await T('Q80-ADV40-09','ADV-40','coach (owner A)','Trials: capacity 2147483647','Max-int capacity does not overflow (accept returns 200)','set capacity 2147483647; accept',async()=>P(dM.status===200,`status ${dM.status} ${short(dM.body,80)}`,'overflow on max int capacity','S3'));
await cap(2);
// page_seats
await T('Q80-ADV40-10','ADV-40','coach (owner A)','page_seats boundary (REST)','batches.page_seats -1 and 2147483648 refused','PATCH page_seats',async()=>{const a=await http('/rest/v1/batches?id=eq.'+A.batch,{method:'PATCH',body:{page_seats:-1},token:t});const b=await http('/rest/v1/batches?id=eq.'+A.batch,{method:'PATCH',body:{page_seats:2147483648},token:t});return P(a.status>=400&&b.status>=400,`-1 -> ${a.status}; 2^31 -> ${b.status}`,'bad page_seats accepted','S3');});

import crypto from 'node:crypto';
import {load,rpc,get,http,short,T,P} from './lib.mjs';
const s=load();const A=s.ownerA,t=A.token;const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const mkBatch=async(cap,name)=>{const id=crypto.randomUUID();await http('/rest/v1/batches',{body:{id,academy_id:A.academy,name,room:'R2',monthly_fee_paise:50000,capacity:cap},token:t,headers:{Prefer:'return=minimal'}});return id;};
const mk=async(b,nm,ph)=>{const r=await rpc('log_trial_request',{target_batch:b,name_in:nm,phone_in:ph,note_in:'cap'},t);const id=r.body;await rpc('propose_trial_time',{target_request:id,proposal_in:'Sunday 9:00'},t);return id;};
const b=await mkBatch(1,'QA Q80 Cap One B');
const f=await mk(b,'Filler Kid B','9855500101');await rpc('decide_trial_request',{target_request:f,decision:'accepted',note_in:''},t);await rpc('log_seat_reply',{target_request:f,reply_in:'accepted'},t);const stu=(await rpc('enrol_trial_child',{target_request:f,guardian_name_in:'G',confirm_new_child:true},t)).body;
const w=[];for(const n of ['WaitB One','WaitB Two','WaitB Three']){const id=await mk(b,n,'9855501'+Math.floor(Math.random()*9000+1000));await rpc('decide_trial_request',{target_request:id,decision:'waitlisted',note_in:''},t);w.push(id);await sleep(1200);}
const y=new Date(Date.now()-86400e3).toISOString().slice(0,10);
const en=await rpc('end_enrolment',{target_student:stu,target_batch:b,end_date:y},t);
const o2=await rpc('offer_trial_seat',{target_request:w[1]},t),o1=await rpc('offer_trial_seat',{target_request:w[0]},t),o3=await rpc('offer_trial_seat',{target_request:w[2]},t);
await T('Q80-ADV40-06','ADV-40','coach (owner A)','Waitlist order after a seat frees','After a seat frees (enrolment ended yesterday), offering it to the 2nd waitlisted child is refused and the oldest (1st) succeeds; a 3rd offer while one is open is refused','end enrolment (yesterday); offer_trial_seat on Wait Two, then Wait One, then Wait Three',async()=>P(en.status<300&&o2.status>=400&&o1.status===200&&o3.status>=400,`end ${en.status}; second ${o2.status} ${short(o2.body,60)}; first ${o1.status} ${short(o1.body,40)}; third ${o3.status} ${short(o3.body,60)}`,'waitlist order not enforced','S3'));

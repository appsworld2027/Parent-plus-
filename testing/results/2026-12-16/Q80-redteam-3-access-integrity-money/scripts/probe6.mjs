import {load,rpc,get,short} from './lib.mjs';
const s=load();const A=s.ownerA,t=A.token;
const b=(await get('batches?select=id,name,capacity&name=eq.QA Q80 Cap One',t)).body[0];
const tr=(await get('trial_requests?select=id,status,child_name,waitlisted_at,seat_offered_at,family_reply,hold_expires_at&batch_id=eq.'+b.id+'&order=created_at',t)).body;console.log(tr);
const en=(await get('enrolments?select=id,ends_on&batch_id=eq.'+b.id,t)).body;console.log(en);
const w1=tr.find(x=>x.child_name==='Wait One');const r=await rpc('offer_trial_seat',{target_request:w1.id},t);console.log(JSON.stringify(r.body));

import {load,rpc,get,short} from './lib.mjs';
const s=load();const A=s.ownerA,t=A.token;
const tr=(await get('trial_requests?select=id,status,child_name,decision_note&academy_id=eq.'+A.academy+'&order=created_at',t)).body;console.log(tr);
const acc=tr.find(x=>x.status==='accepted');
for(const a of [{target_request:acc.id,guardian_name_in:'Guardian X'},{target_request:acc.id,guardian_name_in:'Guardian X',confirm_new_child:true}]){const r=await rpc('enrol_trial_child',a,t);console.log(r.status,JSON.stringify(r.body));}
const r=await rpc('decide_trial_request',{target_request:tr[0].id,decision:'accepted',note_in:''},t);console.log(JSON.stringify(r.body));

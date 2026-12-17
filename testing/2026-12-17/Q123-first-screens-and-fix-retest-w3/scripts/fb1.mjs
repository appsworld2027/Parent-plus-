import {rpc,get,load,save,uuid,short} from './lib.mjs';const s=load();const O=s.owner,C=s.coach;
const id=uuid();let r=await rpc('save_observation',{target_academy:O.academy,target_observation:id,expected_revision:0,target_batch:O.batch,target_session:null,audience_kind:'student',recipient_ids:[O.kid],note_text:'Q123 Aarav solved the fractions page with care today. Try 5 sums at home.',desired_status:'recorded'},C.token);console.log('save',r.status,short(r.body,200));
const rev=r.body?.revision??1;
r=await rpc('queue_parent_feedback',{target_academy:O.academy,target_observation:id,expected_revision:rev,target_request:uuid(),selected_students:[O.kid],selected_media:[]},C.token);console.log('queue',r.status,short(r.body,200));

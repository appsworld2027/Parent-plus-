import {rpc,get,load,save,uuid,short,signin} from './lib.mjs';
await signin('coach');const s=load();const C=s.coach;
const mk=async(k,b,e)=>{const id=uuid();const r=await rpc('save_class_session',{target_academy:C.academy,target_session:id,target_batch:C.batch,begins_at:b,finishes_at:e,class_room:'Room 1',class_status:'scheduled'},C.token);console.log(k,r.status,short(r.body,100));C.sess=C.sess||{};C.sess[k]=id;};
await mk('today','2026-12-16T04:30:00Z','2026-12-16T05:30:00Z');   // 10:00-11:00 IST today (held)
await mk('yesterday','2026-12-15T04:30:00Z','2026-12-15T05:30:00Z');
await mk('tomorrow','2026-12-17T04:30:00Z','2026-12-17T05:30:00Z');  // upcoming
await mk('evening','2026-12-16T18:00:00Z','2026-12-16T18:25:00Z');   // 23:30-23:55 IST today
const mark=async(k,m)=>{const r=await rpc('save_class_attendance',{target_session:C.sess[k],expected_revision:0,marks:m},C.token);console.log('mark',k,r.status,short(r.body,100));};
await mark('today',[{student_id:C.kids.a1,status:'present'},{student_id:C.kids.a2,status:'absent'}]);
await mark('yesterday',[{student_id:C.kids.a1,status:'late'},{student_id:C.kids.a2,status:'present'}]);
save(s);

import {rpc,get,load,short,signin} from './lib.mjs';
await signin('coach');const C=load().coach;
const T=['2026-12-17T04:30:00.000Z','2026-12-17T05:30:00.000Z'];
const t=Date.now();const r=await rpc('save_class_attendance_checked',{target_session:C.sess.today,expected_revision:0,expected_context:`${C.batch}|${T[0]}|${T[1]}|scheduled`,marks:[{student_id:C.kids.a1,status:'present'},{student_id:C.kids.a2,status:'absent'}]},C.token);
console.log(r.status,short(r.body,200),Date.now()-t);

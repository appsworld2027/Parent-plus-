import {rpc,load,short,signin} from './lib.mjs';
await signin('coach');const C=load().coach;const t=Date.now();
let r=await rpc('save_class_attendance_checked',{target_session:C.sess.tomorrow,expected_revision:0,expected_context:'x',marks:[]},C.token);console.log('tomorrow',r.status,short(r.body,100),Date.now()-t);
const t2=Date.now();r=await rpc('save_class_attendance_checked',{target_session:C.sess.evening,expected_revision:0,expected_context:`${C.batch}|2026-12-16T18:00:00.000Z|2026-12-16T18:25:00.000Z|scheduled`,marks:[{student_id:C.kids.a1,status:'present'}]},C.token);console.log('evening',r.status,short(r.body,100),Date.now()-t2);

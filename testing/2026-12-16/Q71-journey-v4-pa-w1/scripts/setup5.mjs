import {rpc,load,short,signin} from './lib.mjs';
await signin('coach');const s=load();const C=s.coach;
const T={today:['2026-12-16T04:30:00.000Z','2026-12-16T05:30:00.000Z'],yesterday:['2026-12-15T04:30:00.000Z','2026-12-15T05:30:00.000Z']};
const mark=async(k,m)=>{const ctx=`${C.batch}|${T[k][0]}|${T[k][1]}|scheduled`;const r=await rpc('save_class_attendance_checked',{target_session:C.sess[k],expected_revision:0,expected_context:ctx,marks:m},C.token);console.log('mark',k,r.status,short(r.body,120));};
await mark('today',[{student_id:C.kids.a1,status:'present'},{student_id:C.kids.a2,status:'absent'}]);
await mark('yesterday',[{student_id:C.kids.a1,status:'late'},{student_id:C.kids.a2,status:'present'}]);

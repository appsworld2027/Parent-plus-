import {get,load,short,signin} from './lib.mjs';
await signin('coach');const C=load().coach;
console.log(short((await get('attendance?select=student_id,status,session_id&session_id=eq.'+C.sess.today,C.token)).body,400));
console.log(short((await get('class_sessions?select=id,status,attendance_revision&academy_id=eq.'+C.academy,C.token)).body,600));

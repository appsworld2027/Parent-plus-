import {get,rpc,load,signin} from './lib.mjs';
const C=load().coach;
let r=await get('class_attendance?select=*&limit=5',C.token);console.log('att',r.status,JSON.stringify(r.body).slice(0,400));
const pa=await signin('parentA');
r=await rpc('get_parent_attendance_sessions',{},pa.token);console.log('pa sessions',r.status,JSON.stringify(r.body).slice(0,900));

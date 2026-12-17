import {signin,get,rpc,short} from './q.mjs';
const c=await signin('qa-q74-owner@example.test');
const b=(await get('batches?select=id,name',c.token)).body;console.log(b);
const e=await get('enrolments?select=batch_id,student_id,status',c.token);console.log(short(e).slice(0,200));
const s=(await get('students?select=id,name',c.token)).body;console.log(s.map(x=>x.name).join(','));
if(Array.isArray(e.body)){for(const x of b){console.log(x.name,e.body.filter(y=>y.batch_id===x.id).length)}}

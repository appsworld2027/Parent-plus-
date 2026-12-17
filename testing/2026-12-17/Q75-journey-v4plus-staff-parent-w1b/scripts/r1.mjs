import {signin,rpc,get,short} from './q.mjs';
const c=await signin('qa-q75-coach@example.test');
for(const t of ['batches?select=id,name','students?select=id,name','academies?select=id,name','enrolments?select=*','staff_members?select=*','academy_staff?select=*','coach_persona?select=*','observations?select=id']){const r=await get(t,c.token);console.log(t,r.status,short(r.body).slice(0,300));}

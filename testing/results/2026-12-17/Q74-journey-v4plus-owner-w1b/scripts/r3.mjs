import {signin,get,short} from './q.mjs';
const c=await signin('qa-q74-owner@example.test');
const b=(await get('batches?select=id,name,monthly_fee_paise',c.token)).body;
const e=(await get('enrolments?select=batch_id,student_id',c.token)).body;
for(const x of b)console.log(x.name,e.filter(y=>y.batch_id===x.id).length,x.monthly_fee_paise);
console.log('students',(await get('students?select=id',c.token)).body.length,'enrol',e.length);

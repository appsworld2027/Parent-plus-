import {signin,rpc,get,short} from './q.mjs';
const c=await signin('qa-q73-coach@example.test');
console.log(short((await get('academies?select=id,name&limit=3',c.token)).body));
console.log(short((await get('students?select=id,name,academy_id&limit=10',c.token)).body));

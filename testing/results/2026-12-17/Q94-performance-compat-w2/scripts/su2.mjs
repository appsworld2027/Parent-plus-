import {signin,rpc,short} from './q.mjs';
const c=await signin('qa-q94-small@example.test');
const r=await rpc('create_academy',{academy_name:'Q94 Small Studio',owner_name:'Q94 Small Coach'},c.token);console.log(r.status,short(r.body));

import {signin,rpc,short} from './q.mjs';
for (const e of ['qa-q94-big@example.test','qa-q94-small@example.test']){const c=await signin(e);console.log(e,c.uid?'ok':'fail',c.uid);}
const c=await signin('qa-q94-big@example.test');
const r=await rpc('create_academy',{academy_name:'Q94 Big Academy',owner_name:'Q94 Big Coach'},c.token);console.log(r.status,short(r.body));

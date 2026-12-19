import {signin,get,short} from './q.mjs';
const c=await signin('qa-q74-owner@example.test');
for(let i=0;i<6;i++){const t=Date.now();const r=await get('batches?select=id',c.token);console.log('GET batches',r.status,Date.now()-t,'ms');}

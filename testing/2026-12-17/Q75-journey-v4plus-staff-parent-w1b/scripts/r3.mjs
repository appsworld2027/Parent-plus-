import {signin,get} from './q.mjs';
const t0=Date.now();const c=await signin('qa-q75-owner@example.test');console.log('signin ms',Date.now()-t0,!!c.token);
const t1=Date.now();const r=await get('batches?select=id,name',c.token);console.log(r.status,Date.now()-t1);

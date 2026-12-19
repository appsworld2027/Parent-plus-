import {signin,rpc,get,short} from './q.mjs';
const t=Date.now();const c=await signin('qa-q115-coach@example.test');console.log('signin ms',Date.now()-t,!!c.token,c.uid);

import {signin,rpc,get,short,http} from './q.mjs';
const c=await signin('qa-q73-coach@example.test');
const r=await rpc('get_my_coach_page',{},c.token);console.log(JSON.stringify(r.body).replace(/[a-f0-9]{64}/g,'[tok]').slice(0,1500));
console.log(JSON.stringify(r.body).match(/[a-f0-9]{64}/)?.[0]?'token present':'no token');

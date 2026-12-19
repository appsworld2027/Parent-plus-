import {signin,get,rpc,short} from './q.mjs';
const c=await signin('qa-q74-owner@example.test');
console.log(short((await get('batches?select=id,name,monthly_fee_paise',c.token))));
console.log(short((await get('students?select=id,name',c.token))).slice(0,600));
console.log(short(await rpc('list_pending_changes',{},c.token)));

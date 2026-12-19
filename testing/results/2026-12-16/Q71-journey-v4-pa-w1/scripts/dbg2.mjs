import {rpc,get,load,short,signin} from './lib.mjs';
const C=load().coach;const pA=await signin('parentA');
console.log('today signals',short((await rpc('get_parent_today_signals',{},pA.token)).body,500));
for(const k of ['today','evening']){const r=await rpc('send_parent_signal',{target_session:C.sess[k],target_student:C.kids.a1,signal:'missing_today'},pA.token);console.log(k,r.status,short(r.body,100));}

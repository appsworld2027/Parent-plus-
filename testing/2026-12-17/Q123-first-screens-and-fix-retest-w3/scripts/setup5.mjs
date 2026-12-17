import {rpc,get,load,save,uuid,short} from './lib.mjs';const s=load();const O=s.owner;
let r=await rpc('possible_claims',{target_academy:O.academy},O.token);console.log('claims',r.status,short(r.body,500));
r=await get('fee_payment_claims?select=*&academy_id=eq.'+O.academy,O.token);console.log('tbl',r.status,short(r.body,500));

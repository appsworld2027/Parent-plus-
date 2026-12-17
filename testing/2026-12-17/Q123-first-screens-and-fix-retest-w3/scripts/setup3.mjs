import {rpc,get,load,save,uuid,short} from './lib.mjs';const s=load();const O=s.owner,P=s.parent;
let r=await rpc('get_coach_families',{target_academy:O.academy},O.token);console.log('fam',r.status,short(r.body,600));
r=await rpc('get_parent_connection_requests',{},P.token);console.log('preq',r.status,short(r.body,400));

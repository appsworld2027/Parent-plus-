import {rpc,get,load,save,uuid,short} from './lib.mjs';const s=load();const O=s.owner,P=s.parent;
let r=await rpc('review_parent_connection_request',{target_request:'16859e3d-f7b4-4f88-9b4f-b52fd173e92d',approve:true},O.token);console.log('approve',r.status,short(r.body,300));
r=await rpc('get_coach_families',{target_academy:O.academy},O.token);console.log('fam',r.status,short(r.body,400));

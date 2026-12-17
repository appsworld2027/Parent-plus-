import {rpc,load,short,get} from './lib.mjs';const s=load();const O=s.owner;
let r=await rpc('publish_coach_page',{},O.token);console.log(JSON.stringify(r.body).replace(/[a-f0-9]{64}/g,'[tok]').slice(0,900));
r=await rpc('public_coach_page_v2',{p_ref:'qa-q123-maths'},null);console.log('anon',r.status,short(r.body,300));

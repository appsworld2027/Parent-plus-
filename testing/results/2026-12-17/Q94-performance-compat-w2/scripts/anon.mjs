import {rpc,short} from './q.mjs';
const r=await rpc('public_coach_page_v2',{p_ref:'qa94-art-studio'});console.log(r.status,short(r.body).slice(0,300));

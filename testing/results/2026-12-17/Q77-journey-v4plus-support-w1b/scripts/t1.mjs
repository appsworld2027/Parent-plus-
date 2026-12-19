import {http,short} from './q.mjs';
for(const [n,f,a] of [['anon rpc unknown ref','record_page_event_by_ref',{p_ref:'qa-q77-no-such-page',p_kind:'view'}]]){const t=Date.now();const r=await http('/rest/v1/rpc/'+f,{body:a});console.log(n,r.status,short(r.body).slice(0,100),Date.now()-t);}
const t=Date.now();const r=await http('/rest/v1/product_events',{body:{user_id:'00000000-0000-0000-0000-000000000000',event:'today_opened'}});console.log('anon insert',r.status,short(r.body).slice(0,120),Date.now()-t);

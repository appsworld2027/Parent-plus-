import {signIn,em,load,save} from './lib.mjs'; const s=load(); const cX=await signIn(em('ownerx'));
const r=await cX.rpc('get_coach_parent_requests',{target_academy:s.academyX}); console.log(r.error?.message, JSON.stringify(r.data).slice(0,600));
for(const q of r.data??[]) { const id=q.id??q.request_id; console.log('approve',(await cX.rpc('review_parent_connection_request',{target_request:id,approve:true})).error?.message??'ok'); }
const c=await signIn(em('parentp')); console.log('conn',JSON.stringify((await c.rpc('get_parent_coach_connections')).data).slice(0,400));

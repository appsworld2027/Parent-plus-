import { signIn, load } from './lib.mjs';
const s=load(); const cX=await signIn(s.emails.ownerX);
const r=await cX.rpc('get_coach_parent_requests',{target_academy:s.academyX}); console.log(r.data.map(x=>({id:x.id,status:x.status})));
for(const q of r.data) { const a=await cX.rpc('review_parent_connection_request',{target_request:q.id,approve:true}); console.log('approve',a.error?.message??a.data); }
const cD=await signIn(s.emails.parentD); const c=await cD.rpc('get_parent_coach_connections'); console.log('D conns', JSON.stringify(c.data), c.error?.message);
const inv=await cX.rpc('list_assistant_invites',{target_academy:s.academyX}); console.log('invites',JSON.stringify(inv.data?.map(i=>({id:i.id,status:i.status??i.redeemed_at}))));
const as=await cX.rpc('list_assistants',{target_academy:s.academyX}); console.log('assistants',JSON.stringify(as.data));

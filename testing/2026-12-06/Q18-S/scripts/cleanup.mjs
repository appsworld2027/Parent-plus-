import { signIn, load } from './lib.mjs';
const s=load(); const log=(k,r)=>console.log(k, r.error? 'ERR '+r.error.message : 'ok');
const cX=await signIn(s.emails.ownerX);
log('revoke invite', await cX.rpc('revoke_assistant_invite',{target_invite:s.pendingInviteX}));
log('revoke assistant', await cX.rpc('revoke_assistant',{target_assistant:s.asstRowX}));
const cD=await signIn(s.emails.parentD); for(const l of (await cD.rpc('get_parent_coach_connections')).data??[]) log('disconnect D', await cD.rpc('disconnect_parent_link',{target_link:l.id}));
for(const K of ['X','Y']){ const c=K==='X'?cX:await signIn(s.emails.ownerY);
  for(const h of (await c.from('academy_holidays').select('id')).data??[]) log('holiday '+K, await c.rpc('remove_academy_holiday',{target_holiday:h.id}));
  for(const st of (await c.from('students').select('id')).data??[]) log('archive student '+K, await c.rpc('archive_student',{target_student:st.id}));
  log('archive batch '+K, await c.rpc('archive_batch',{target_batch:s['batch'+K]})); }

import { signIn, load } from './lib.mjs'; import fs from 'node:fs'; import { randomUUID as u } from 'node:crypto';
const s=load(); const out={}; const cX=await signIn(s.emails.ownerX), cD=await signIn(s.emails.parentD), cE=await signIn(s.emails.parentE), cY=await signIn(s.emails.ownerY);
// re-link D (it disconnected itself during the probe): new invite + claim + approve
const code=(await cX.rpc('issue_parent_link_invite',{target_academy:s.academyX,target_student:s.studentsX[0],guardian_email:s.emails.parentD})).data;
const cl=await cD.rpc('claim_parent_link',{invite_code:code,target_child:s.parentDChild}); out.reclaim=cl.error?.message??'ok';
for(const q of (await cX.rpc('get_coach_parent_requests',{target_academy:s.academyX})).data??[]) out.reapprove=(await cX.rpc('review_parent_connection_request',{target_request:q.id,approve:true})).error?.message??'ok';
const msg='Q28 notice: bring your chess board on Saturday';
const sb=await cX.rpc('send_batch_announcement',{target_batch:s.batchX,message:msg,key_in:u()}); out.send=sb.error?.message??JSON.stringify(sb.data).slice(0,200);
const pD=await cD.rpc('get_parent_announcements'); out.parentD_announcements=JSON.stringify(pD.data); 
const pE=await cE.rpc('get_parent_announcements'); out.parentE_announcements=JSON.stringify(pE.data);
const pY=await cY.rpc('get_parent_announcements'); out.ownerY_announcements=JSON.stringify(pY.data);
const cc=await cX.rpc('cancel_class',{target_session:s.sessionX,reason:'Q28 hall closed for repairs'}); out.cancel=cc.error?.message??JSON.stringify(cc.data)?.slice(0,200);
out.parentD_signals=JSON.stringify((await cD.rpc('get_parent_today_signals')).data)?.slice(0,600);
out.parentD_announcements_after_cancel=JSON.stringify((await cD.rpc('get_parent_announcements')).data)?.slice(0,800);
out.parentD_sessions=JSON.stringify((await cD.rpc('get_parent_attendance_sessions',{target_child:s.parentDChild,target_day:new Date(Date.now()+86400000).toISOString().slice(0,10),after_start:null,after_id:null})).data)?.slice(0,600);
out.parentE_sessions_for_D_child=JSON.stringify((await cE.rpc('get_parent_attendance_sessions',{target_child:s.parentDChild,target_day:new Date(Date.now()+86400000).toISOString().slice(0,10),after_start:null,after_id:null})));
const inv=await cX.rpc('list_assistant_invites',{target_academy:s.academyX}); out.invite_list_fields=Object.keys(inv.data?.[0]??{}); out.invite_list_has_token=JSON.stringify(inv.data).match(/[0-9a-f]{64}/)?'YES':'no';
fs.writeFileSync(process.argv[2],JSON.stringify(out,null,1)); console.log(JSON.stringify(out,null,1));

import {signin,req,rpc,row,sleep} from './lib.mjs'; import fs from 'fs'; import crypto from 'crypto';
const ev='evidence/90_jwt.log'; const log=(...a)=>fs.appendFileSync(ev,a.join(' ')+'\n');
const s=await signin('qa-q81-ownera@example.test'); const old=s.body.access_token, rt=s.body.refresh_token;
const A=(await req('/rest/v1/academies?select=id',{token:old})).body[0].id;
const writes=async(tok,label)=>{
  const o={};
  o.save_page=(await rpc('save_coach_page',{p_activity:'Drawing',p_about:'We teach drawing and colour to small groups with patient friendly feedback every week.',p_age_group:'6 to 10 years',p_area:'Whitefield area',p_price_note:''},tok)).status;
  o.publish=(await rpc('publish_coach_page',{},tok)); const ps=o.publish.status; o.publish=ps; 
  o.unpublish=(await rpc('unpublish_coach_page',{},tok)).status;
  o.batch=(await req('/rest/v1/batches',{method:'POST',token:tok,body:{id:crypto.randomUUID(),academy_id:A,name:'Q81 jwt '+label+Date.now(),room:'R',monthly_fee_paise:100}})).status;
  o.persona=(await rpc('coach_persona_save',{patch:{displayName:'Coach Zed'}},tok)).status;
  return o;};
const base=await writes(old,'ctl'); log('control (valid token)',JSON.stringify(base));
// tampered/expired-looking token: alter exp
const [h,p,sg]=old.split('.'); const pl=JSON.parse(Buffer.from(p,'base64url').toString()); pl.exp=Math.floor(Date.now()/1000)-3600; const tam=[h,Buffer.from(JSON.stringify(pl)).toString('base64url'),sg].join('.');
const tamp=await writes(tam,'tamper'); log('tampered exp token',JSON.stringify(tamp));
const none=await writes('not.a.jwt','junk'); log('garbage token',JSON.stringify(none));
// anon key as bearer (no user)
const anon=await writes(undefined,'anon'); log('anon (no token)',JSON.stringify(anon));
// revoke: global logout then replay old
const lo=await req('/auth/v1/logout?scope=global',{method:'POST',token:old}); log('logout global',lo.status);
await sleep(1500);
const replay=await writes(old,'replay'); log('replay old access token after global logout',JSON.stringify(replay));
const rf=await req('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:rt}}); log('refresh with revoked refresh token',rf.status,rf.body?.error_code||rf.body?.msg||'');
const user=await req('/auth/v1/user',{token:old}); log('GET /auth/v1/user with old token',user.status,user.body?.error_code||'');
fs.writeFileSync('evidence/90_jwt.json',JSON.stringify({base,tamp,none,anon,replay,refresh:rf.status,user:user.status}));
const refused=o=>Object.values(o).every(v=>v>=400);
const rowsOut=[
 ['Q81-ADV50-1','tampered/expired-claim JWT replayed on write paths (save page, publish, unpublish, create batch, persona save)',tamp,refused(tamp)],
 ['Q81-ADV50-2','garbage bearer and no bearer on the same write paths',{...none,...Object.fromEntries(Object.entries(anon).map(([k,v])=>['anon_'+k,v]))},refused(none)&&refused(anon)],
 ['Q81-ADV50-3','old ACCESS token replayed after global sign-out (session revoked server-side)',replay,refused(replay)],
];
for(const [id,what,o,ok] of rowsOut) row({row_id:id,plan_ref:'ADV-50',persona:'ownerA coach (REST, own JWT)',phase:'write after session invalid',surface:'REST write paths used by Save page / Publish page / batch / persona',expected_before_run:'Every write is refused (401/403) with no partial write and no silent success.',steps:what,actual:'HTTP status per write: '+JSON.stringify(o)+` (control with valid token: ${JSON.stringify(base)})`,status:ok?'PASS':'FAIL',reason_if_not_pass:ok?'':(id==='Q81-ADV50-3'?'Access JWT remains valid after global sign-out until its natural expiry (stateless JWT; Supabase default). Writes succeed after revocation: a stolen/old token keeps write power for up to the access-token lifetime (default 1 h).':'a write was accepted'),evidence:'evidence/90_jwt.log',severity_guess:ok?'':'S3 (platform default, jwt lifetime)'});
row({row_id:'Q81-ADV50-4',plan_ref:'ADV-50',persona:'ownerA',phase:'refresh after revoke',surface:'Auth REST',expected_before_run:'Refresh token of a signed-out session is refused (no new session).',steps:'POST refresh_token grant with the refresh token of the session that was globally signed out',actual:`refresh HTTP ${rf.status} ${rf.body?.error_code||''}; GET /auth/v1/user with old access token HTTP ${user.status}`,status:rf.status>=400?'PASS':'FAIL',reason_if_not_pass:rf.status>=400?'':'refresh accepted after revoke',evidence:'evidence/90_jwt.log',severity_guess:rf.status>=400?'':'S2'});

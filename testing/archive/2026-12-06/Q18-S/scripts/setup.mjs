import { client, signIn, load, save, PW } from './lib.mjs';
import { randomUUID as u } from 'node:crypto';
const R='0409', em=r=>`qa-q28-${R}-${r}@example.test`;
const s=load(); s.emails={ownerX:em('ownerx'),ownerY:em('ownery'),asstX:em('asstx'),parentD:em('parentd'),parentE:em('parente')};
const log=(k,r)=>console.log(k, r.error? 'ERR '+r.error.message : JSON.stringify(r.data)?.slice(0,300));
async function signup(e){ const c=client(); const r=await c.auth.signUp({email:e,password:PW}); if(r.error && !/already/i.test(r.error.message)) throw r.error; return signIn(e); }
async function owner(key,acName,ownName,kids){
  const c = key==='X'? await signIn(s.emails.ownerX) : await signup(s.emails.ownerY);
  let a=await c.from('academies').select('id,name').maybeSingle();
  if(!a.data){ log('create_academy '+key, await c.rpc('create_academy',{academy_name:acName,owner_name:ownName})); a=await c.from('academies').select('id,name').maybeSingle(); }
  const A=a.data.id; s['academy'+key]=A;
  const batch=s['batch'+key]??u(); s['batch'+key]=batch;
  log('batch '+key, await c.from('batches').upsert({id:batch,academy_id:A,name:`Q28 ${key} Evening Chess`,room:'Hall 1',monthly_fee_paise:150000},{onConflict:'id'}));
  s['students'+key]=s['students'+key]??kids.map(()=>u());
  for(const [i,k] of kids.entries()) log('student '+k, await c.rpc('save_student_profile',{target_academy:A,target_student:s['students'+key][i],student_name:k,age_years:9,guardian_name:`Guardian of ${k}`,guardian_email:k.startsWith('Ria')?s.emails.parentD:`qa-q28-${R}-guardian${i}${key.toLowerCase()}@example.test`,guardian_phone:'+91 90000 0000'+i,batch_ids:[batch],student_level:'unassessed'}));
  const sess=s['session'+key]??u(); s['session'+key]=sess; const st=new Date(Date.now()+86400000); st.setUTCHours(12,0,0,0);
  log('session '+key, await c.rpc('save_class_session',{target_academy:A,target_session:sess,target_batch:batch,begins_at:st.toISOString(),finishes_at:new Date(st.getTime()+3600000).toISOString(),class_room:'Hall 1',class_status:'scheduled'}));
  log('safety '+key, await c.rpc('save_student_safety_note',{target_student:s['students'+key][0],note_text:`Q28 ${key} PRIVATE safety note: asthma inhaler in bag`}));
  return c;
}
const cX=await owner('X','QA Q28 Academy X','Owner X Test',['Ria Test','Aarav Test']);
const cY=await owner('Y','QA Q28 Academy Y','Owner Y Test',['Kabir Test']);
save(s);
// assistant
const cC=await signup(s.emails.asstX);
const inv=await cX.rpc('create_assistant_invite',{target_academy:s.academyX,batch_ids:[s.batchX],valid_days:7}); log('assistant invite',inv);
const tok = typeof inv.data==='string'? inv.data : inv.data?.token ?? inv.data?.invite_token;
if(tok) log('redeem', await cC.rpc('redeem_assistant_invite',{invite_token:tok}));
// parents
for (const [k,child] of [['parentD','Ria Test'],['parentE','Zoya Test']]) {
  const c=await signup(s.emails[k]);
  let f=await c.from('parent_families').select('id').maybeSingle();
  if(!f.data){ const id=u(); log('family '+k, await c.from('parent_families').insert({id,owner_id:(await c.auth.getUser()).data.user.id,parent_name:`${k} Test`,name:`${k} family`,timezone:'Asia/Kolkata'})); f={data:{id}}; }
  s[k+'Family']=f.data.id; s[k+'Child']=s[k+'Child']??u();
  log('child '+k, await c.from('family_children').upsert({id:s[k+'Child'],family_id:f.data.id,name:child,born_on:'2017-05-01',color:'sky'}));
  s[k+'User']=(await c.auth.getUser()).data.user.id;
  if(k==='parentD'){
    const code=await cX.rpc('issue_parent_link_invite',{target_academy:s.academyX,target_student:s.studentsX[0],guardian_email:s.emails.parentD}); log('invite',{data:code.data?.slice?.(0,8)+'…',error:code.error});
    log('preview', await c.rpc('preview_parent_link',{invite_code:code.data}));
    log('claim', await c.rpc('claim_parent_link',{invite_code:code.data,target_child:s[k+'Child']}));
    const reqs=await cX.rpc('get_coach_parent_requests',{target_academy:s.academyX}); log('requests',reqs);
    for(const q of reqs.data??[]) if(q.status==='pending') log('approve', await cX.rpc('review_parent_connection_request',{target_request:q.id,approve:true}));
    log('D connections', await c.rpc('get_parent_coach_connections'));
  }
}
for(const k of ['ownerX','ownerY','asstX']) s[k+'User']=(await (await signIn(s.emails[k])).auth.getUser()).data.user.id;
save(s); console.log(JSON.stringify(s,null,1));

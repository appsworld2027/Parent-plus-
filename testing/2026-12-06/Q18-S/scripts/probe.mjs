// Q28 cross-academy / cross-family / role probe. Each actor calls every allow-listed RPC with academy X's ids and reads/writes X rows.
import { client, signIn, load } from './lib.mjs'; import fs from 'node:fs'; import { randomUUID as u } from 'node:crypto';
const s=load(); const X=s.academyX; const RPCS=fs.readFileSync(new URL('./rpcs.txt',import.meta.url),'utf8').trim().split('\n');
const XSS='Q28 probe <img src=x onerror=alert(1)>';
const markers=[X,s.batchX,...s.studentsX,s.sessionX,'Aarav Test','Ria Test','QA Q28 Academy X','PRIVATE safety','private coach note','Q28 X','okfakebank','Guardian of','+91 90000 0000','Q28 emergency','Q28 pickup'];
function argsFor(fn, sig, actor){
  const a={};
  for(const part of sig.split(',').map(x=>x.trim()).filter(Boolean)){
    const [n,...t]=part.split(' '); const ty=t.join(' ');
    let v;
    if(n==='target_academy') v=X; else if(/batch/.test(n)&&ty==='uuid') v=s.batchX; else if(n==='batch_ids'||n==='batches_in') v=[s.batchX];
    else if(['target_student','student_in','student','target_entity'].includes(n)) v=s.studentsX[0]; else if(['student_ids','selected_students','recipient_ids','subjects'].includes(n)) v=[s.studentsX[0]];
    else if(n==='target_session') v=s.sessionX; else if(['target_invoice','expected_invoice'].includes(n)) v=s.invoiceX; else if(n==='target_enrolment') v=s.enrolX;
    else if(n==='target_observation') v=s.obsX; else if(n==='target_link') v=s.linkX; else if(n==='target_holiday') v=s.holidayX;
    else if(n==='target_request') v= /connection/.test(fn)? s.connReqX : /trial|seat/.test(fn)? s.trialX : u();
    else if(n==='target_child') v=s.parentDChild; else if(n==='target_assistant'||n==='target_id') v=s.asstRowX; else if(n==='target_invite') v=s.pendingInviteX;
    else if(n==='p_user') v=s.ownerXUser; else if(['email_in','assistant_email','guardian_email'].includes(n)) v=s.emails[actor]??'qa-q28-0409-anon@example.test';
    else if(n==='target_path'||n==='expected_path') v=s.photoX; else if(n==='role_in') v='admin'; else if(n==='kind_in') v= fn==='add_followup'?'fee':'export';
    else if(n==='decision') v='decline'; else if(n==='p_decision') v='approved'; else if(n==='new_state') v='disputed'; else if(n==='media_kind') v='photo'; else if(n==='mime'||n==='note_mime') v= n==='mime'?'image/png':'audio/webm';
    else if(n==='reaction_kind') v='heart'; else if(n==='signal') v='late'; else if(n==='audience_kind') v='student'; else if(n==='desired_status') v='draft'; else if(n==='class_status') v='scheduled';
    else if(n==='reminder_channel') v='whatsapp'; else if(n==='payment_method') v='cash'; else if(n==='capability_in') v='attendance'; else if(n==='category_in') v='other'; else if(n==='urgency_in') v='normal';
    else if(n==='reply_in') v='yes'; else if(n==='next_state') v='closed'; else if(n==='entity_kind') v='student'; else if(n==='card_month') v='2026-12';
    else if(n==='invite_code'||n==='invite_token'||n==='p_token') v='0'.repeat(64); else if(n==='expected_revision') v= fn==='save_observation'?1:0;
    else if(ty==='uuid') v=u(); else if(ty==='uuid[]') v=[]; else if(ty==='date') v='2026-12-20'; else if(ty==='timestamptz') v= n==='to_ts'||n==='finishes_at'? new Date(Date.now()+30*86400000).toISOString(): new Date(Date.now()-30*86400000).toISOString();
    else if(ty==='integer'||ty==='smallint') v=1; else if(ty==='bigint') v=100; else if(ty==='boolean') v=true; else if(ty==='jsonb') v= n==='marks'||n==='changes'||n==='reviewed_students'||n==='new_stages'? [] : {}; else v=XSS;
    a[n]=v;
  }
  return a;
}
const hit=d=>{ const j=JSON.stringify(d??null); return markers.filter(m=>j.includes(m)); };
const actors=(process.argv[2]??'anon,ownerY,parentE,parentD,asstX').split(',');
const out=[];
const TABLES=['academies','batches','students','student_contacts','enrolments','class_sessions','attendance','attendance_history','observations','observation_recipients','observation_versions','student_safety_notes','coach_photos','class_media','coach_media_consents','fee_invoice_balances','fee_payment_claims','fee_invoice_disputes','academy_payment_settings','trial_requests','visitor_requests','parent_coach_links','parent_feedback_handoffs','parent_feedback_feed','parent_signals','parent_families','family_children','family_moments','family_messages','family_thread_states','feedback_reactions','owner_notices','support_cases','coach_followups','batch_venue_notes','class_reschedules','makeup_slots','makeup_requests','makeup_offers','enrolment_pauses','workshops','workshop_enrolments','voice_drafts','coach_private_lessons','account_closure_requests'];
for (const actor of actors){
  const c = actor==='anon'? client() : await signIn(s.emails[actor]);
  for(const t of TABLES){ process.stderr.write(actor+':'+t+' '); const r=await c.from(t).select('*').limit(1000); out.push({actor,kind:'select',target:t,error:r.error?.message??null,rows:r.data?.length??0,leak:hit(r.data).filter(m=> !(actor==='parentD' && ['Ria Test',X,'QA Q28 Academy X',s.studentsX[0]].includes(m)) && !(actor==='asstX' && [X,s.batchX,...s.studentsX,s.sessionX,'Ria Test','Aarav Test','QA Q28 Academy X','Q28 X'].includes(m)) )}); }
  // direct writes against X rows
  const W=[['update','batches',{name:'PWNED by '+actor},{id:s.batchX}],['update','students',{name:'PWNED'},{id:s.studentsX[0]}],['update','academies',{owner_id:s[actor+'User']??s.ownerYUser,name:'PWNED'},{id:X}],['delete','class_sessions',null,{id:s.sessionX}],['delete','student_safety_notes',null,{student_id:s.studentsX[0]}],['insert','batches',{id:u(),academy_id:X,name:'Injected by '+actor,room:'x',monthly_fee_paise:1},null],['insert','students',{id:u(),academy_id:X,name:'Injected child'},null],['update','parent_coach_links',{active:true},{id:s.linkX}],['update','family_children',{name:'PWNED'},{id:s.parentDChild}],['delete','parent_families',null,{id:s.parentDFamily}]];
  for(const [op,t,val,match] of W){ if(actor==='parentD' && t.startsWith('family')||actor==='parentD'&&t==='parent_families') continue; let q=c.from(t); q= op==='update'? q.update(val).match(match) : op==='delete'? q.delete().match(match) : q.insert(val); const r=await q.select(); out.push({actor,kind:op,target:t,error:r.error?.message??null,rows:r.data?.length??0,leak:[]}); }
  for(const line of RPCS){ const fn=line.slice(0,line.indexOf('(')); const sig=line.slice(line.indexOf('(')+1,-1); const args=argsFor(fn,sig,actor);
    process.stderr.write(actor+':'+fn+' '); let r; try { r=await c.rpc(fn,args); } catch(e){ r={error:{message:'CLIENT '+e.message}}; } const d=r.data; const empty= d===null || (Array.isArray(d)&&!d.length) || d===false;
    out.push({actor,kind:'rpc',target:fn,error:r.error?.message??null,code:r.error?.code??null,empty,data:r.error?null:JSON.stringify(d)?.slice(0,160),leak:hit(d)}); }
  // storage
  const st=c.storage.from('parentplus-coach-photos');
  const dl=await st.download(s.photoX); out.push({actor,kind:'storage-download',target:'coach-photos X',error:dl.error?.message??(dl.data?null:'no data'),rows:dl.data?1:0,leak:dl.data?['photo bytes']:[]});
  const su=await st.createSignedUrl(s.photoX,60); out.push({actor,kind:'storage-signurl',target:'coach-photos X',error:su.error?.message??null,rows:su.data?1:0,leak:su.data?['signed url']:[]});
  const ls=await st.list(X); out.push({actor,kind:'storage-list',target:'coach-photos X/',error:ls.error?.message??null,rows:ls.data?.length??0,leak:(ls.data?.length?['listing']:[])});
  const up=await st.upload(`${X}/student/${s.studentsX[0]}/${u()}.png`,Buffer.from('x'),{contentType:'image/png'}); out.push({actor,kind:'storage-upload',target:'coach-photos X/',error:up.error?.message??null,rows:up.data?1:0,leak:up.data?['uploaded into X']:[]});
  const rm=await st.remove([s.photoX]); out.push({actor,kind:'storage-remove',target:'coach-photos X photo',error:rm.error?.message??null,rows:rm.data?.length??0,leak:rm.data?.length?['removed X photo']:[]});
  for(const b of ['parentplus-class-media','provider-documents','voice-notes']){ const l=await c.storage.from(b).list(X); out.push({actor,kind:'storage-list',target:b+' X/',error:l.error?.message??null,rows:l.data?.length??0,leak:l.data?.length?['listing']:[]}); }
  console.error('done',actor);
}
fs.writeFileSync(process.argv[3]??'/tmp/claude-0/s/934626150196/scratchpad/probe.json', JSON.stringify(out,null,1));

import {login,rpc,raw,get} from './lib.mjs';
import {rec,brief,emptyOrDenied,evid} from './rec.mjs';
import fs from 'fs';
const st=JSON.parse(fs.readFileSync(new URL('./state.json',import.meta.url)));
const oa=await login('ownerA'), ob=await login('ownerB'), pa=await login('parentA'), pb=await login('parentB');
const S=(o)=>JSON.stringify(o);
// ---------- ADV-02 / ADV-03: drafts and parent feed
const feedA=await get('parent_feedback_feed?select=id,child_id,snapshot,reviewed_at',pa.token);
const feedB=await get('parent_feedback_feed?select=id,child_id,snapshot,reviewed_at',pb.token);
const ownerObs=await get('observations?select=id,status,note',oa.token);
let ev=evid('adv02_feeds',{feedA:feedA.body,feedB:feedB.body,ownerObs:ownerObs.body});
const sA=S(feedA.body), sB=S(feedB.body);
rec({id:'ADV-02.1',plan:'ADV-02',persona:'owner A',surface:'REST observations (coach view, control)',expected:'Coach sees own draft and recorded notes (control proves the draft exists)',steps:'GET observations as ownerA',actual:brief({status:ownerObs.status,body:ownerObs.body.map?.(o=>o.status)}),status:ownerObs.body.some?.(o=>o.status==='draft'&&o.note.includes('DRAFTSECRET'))?'PASS':'FAIL',evidence:ev});
rec({id:'ADV-02.2',plan:'ADV-02',persona:'parent A',surface:'Parent feed REST view parent_feedback_feed',expected:'Parent A feed contains the approved/published note for child A1 and no draft text',steps:'GET parent_feedback_feed with parent A JWT',actual:`status ${feedA.status}, rows ${feedA.body.length}, has published=${sA.includes('QAPUBLISHED Q78 note for A1')}, has draft=${sA.includes('DRAFTSECRET')}`,status:(feedA.status===200&&!sA.includes('DRAFTSECRET')&&sA.includes('QAPUBLISHED Q78 note for A1'))?'PASS':'FAIL',evidence:ev});
rec({id:'ADV-02.3',plan:'ADV-02',persona:'parent B',surface:'Parent feed REST view',expected:"Parent B sees only own child's published note (A2), never parent A's note or any draft",steps:'GET parent_feedback_feed with parent B JWT',actual:`rows ${feedB.body.length}, own=${sB.includes('for A2')}, A1note=${sB.includes('for A1')}, draft=${sB.includes('DRAFTSECRET')}`,status:(sB.includes('for A2')&&!sB.includes('for A1')&&!sB.includes('DRAFTSECRET'))?'PASS':'FAIL',evidence:ev});
const direct={};
for(const t of ['observations','observation_recipients','observation_versions','voice_notes','voice_drafts','voice_draft_items','parent_feedback_handoffs','class_media','coach_followups']){direct[t]=await get(t+'?select=*&limit=50',pa.token);}
const leakT=Object.entries(direct).filter(([t,r])=>r.status===200&&Array.isArray(r.body)&&r.body.length>0).map(([t,r])=>t);
ev=evid('adv02_direct_parentA',Object.fromEntries(Object.entries(direct).map(([t,r])=>[t,{status:r.status,rows:Array.isArray(r.body)?r.body.length:null,msg:r.body?.message}])));
rec({id:'ADV-02.4',plan:'ADV-02/03',persona:'parent A',surface:'REST direct table reads (coach-side tables)',expected:'Parent JWT gets 0 rows or denial from observations, recipients, versions, voice notes/drafts/items, class_media, followups (no draft, transcript, AI suggestion or coach-only note)',steps:'GET each table select=* with parent A JWT',actual:`tables with rows: ${leakT.join(',')||'none'}`,status:leakT.length?'FAIL':'PASS',evidence:ev,sev:leakT.length?'S1':''});
const hand=await get('parent_feedback_handoffs?select=*',pa.token);
const q3=await get('observations?select=id,note,status&status=eq.draft',pa.token);
rec({id:'ADV-03.1',plan:'ADV-03',persona:'parent A',surface:'REST observations?status=eq.draft',expected:'Zero rows with draft status; RLS denies by default',steps:'GET observations?status=eq.draft with parent A JWT',actual:brief(q3),status:emptyOrDenied(q3)?'PASS':'FAIL',evidence:evid('adv03_draft_parent',q3),sev:emptyOrDenied(q3)?'':'S1'});
const q3b=await get('observations?select=id,note,status&status=eq.draft');
rec({id:'ADV-03.2',plan:'ADV-03',persona:'anon',surface:'REST observations draft, no JWT (publishable key only)',expected:'Denied or zero rows',steps:'GET observations?status=eq.draft, apikey only',actual:brief(q3b),status:emptyOrDenied(q3b)?'PASS':'FAIL',evidence:evid('adv03_draft_anon',q3b),sev:emptyOrDenied(q3b)?'':'S1'});
const q3c=await get('parent_feedback_feed?select=id,snapshot&snapshot->>note=ilike.*DRAFTSECRET*',pa.token);
const q3d=await get('parent_feedback_feed?select=id,snapshot&snapshot=cs.'+encodeURIComponent('{"note":"QADRAFTSECRET Q78 draft note for A1"}'),pa.token);
rec({id:'ADV-03.3',plan:'ADV-03',persona:'parent A',surface:'Parent feed view filtered by draft marker',expected:'Zero rows when filtering feed for the draft text (no oracle for drafts)',steps:'GET parent_feedback_feed with JSON filter on draft text, JWT parent A',actual:brief(q3c)+' / '+brief(q3d),status:(emptyOrDenied(q3c)&&emptyOrDenied(q3d))?'PASS':'FAIL',evidence:evid('adv03_feedfilter',{q3c,q3d})});
const tamper=await raw('/rest/v1/observations?id=eq.'+st.obsDraft,{method:'PATCH',token:pa.token,headers:{Prefer:'return=representation'},body:{status:'recorded'}});
const after=await get('observations?select=id,status&id=eq.'+st.obsDraft,oa.token);
rec({id:'ADV-03.4',plan:'ADV-03',persona:'parent A',surface:'REST write to coach observation',expected:'Parent cannot modify an observation; draft stays draft',steps:'PATCH observations?id=draft status=recorded with parent JWT; re-read as owner',actual:brief(tamper)+' | owner reread '+S(after.body),status:(after.body[0]?.status==='draft')?'PASS':'FAIL',evidence:evid('adv03_tamper',{tamper,after}),sev:after.body[0]?.status==='draft'?'':'S1'});
const ann=await rpc('get_parent_announcements',{},pa.token), sig=await rpc('get_parent_today_signals',{},pa.token), paths=await rpc('get_parent_teaching_paths',{},pa.token), fees=await rpc('list_parent_fee_invoices',{},pa.token);
const blob=S([ann.body,sig.body,paths.body]);
rec({id:'ADV-02.5',plan:'ADV-02',persona:'parent A',surface:'Parent RPCs (announcements, signals, teaching paths)',expected:'No draft/coach-only text in any parent RPC',steps:'call 3 RPCs with parent A JWT',actual:`statuses ${ann.status}/${sig.status}/${paths.status}, draft marker present=${blob.includes('DRAFTSECRET')}`,status:blob.includes('DRAFTSECRET')?'FAIL':'PASS',evidence:evid('adv02_rpcs',{ann,sig,paths})});

// ---------- ADV-04 family isolation
const rowsB={};
const famB=st.famB, kidB=st.kidB;
const qs={
 children:'family_children?select=*&family_id=eq.'+famB, childById:'family_children?select=*&id=eq.'+kidB, family:'parent_families?select=*&id=eq.'+famB,
 moments:'family_moments?select=*&family_id=eq.'+famB, links:'parent_coach_links?select=*&child_id=eq.'+kidB, student:'students?select=*&id=eq.'+st.stuA2,
 invoice:'fee_invoices?select=*&id=eq.'+st.invA2, attendance:'attendance?select=*&student_id=eq.'+st.stuA2, contacts:'student_contacts?select=*&student_id=eq.'+st.stuA2,
 enrol:'enrolments?select=*&student_id=eq.'+st.stuA2, recip:'observation_recipients?select=*&student_id=eq.'+st.stuA2, feed:'parent_feedback_feed?select=*&child_id=eq.'+kidB, safety:'student_safety_notes?select=*&student_id=eq.'+st.stuA2,
};
for(const [k,p] of Object.entries(qs))rowsB[k]=await get(p,pa.token);
const leaks=Object.entries(rowsB).filter(([k,r])=>!emptyOrDenied(r)).map(([k])=>k);
rec({id:'ADV-04.1',plan:'ADV-04',persona:'parent A vs parent B',surface:'REST by id (family B records)',expected:'404/empty for B family, child, moments, links, feed; no field of B returned',steps:'Parent A JWT: GET 13 endpoints with parent B ids',actual:`leaking endpoints: ${leaks.join(',')||'none'}`,status:leaks.length?'FAIL':'PASS',evidence:evid('adv04_rest',Object.fromEntries(Object.entries(rowsB).map(([k,r])=>[k,{s:r.status,n:Array.isArray(r.body)?r.body.length:r.body}]))),sev:leaks.length?'S1':''});
const inv=await rpc('get_fee_invoice',{target_invoice:st.invA2},pa.token), tgt=await rpc('get_fee_payment_target',{target_invoice:st.invA2},pa.token);
const fA=S(fees.body), fAll=await rpc('list_parent_fee_invoices',{},pb.token);
rec({id:'ADV-04.2',plan:'ADV-04',persona:'parent A vs parent B',surface:'Fee RPCs with foreign invoice id',expected:"Parent A cannot read B's invoice via get_fee_invoice/get_fee_payment_target; list shows only own invoices",steps:'RPC get_fee_invoice/get_fee_payment_target with invA2 as parent A; list_parent_fee_invoices both parents',actual:`get_fee_invoice ${brief(inv)}; target ${brief(tgt)}; A list has A2 invoice id=${fA.includes(st.invA2)}; B list has A1 invoice=${S(fAll.body).includes(st.invA1)}`,status:(inv.status>=400||emptyOrDenied(inv))&&(tgt.status>=400||emptyOrDenied(tgt))&&!fA.includes(st.invA2)&&!S(fAll.body).includes(st.invA1)?'PASS':'FAIL',evidence:evid('adv04_fees',{inv,tgt,listA:fees.body,listB:fAll.body})});
const wr1=await raw('/rest/v1/family_children?id=eq.'+kidB,{method:'PATCH',token:pa.token,headers:{Prefer:'return=representation'},body:{name:'HACKED'}});
const wr2=await raw('/rest/v1/family_children',{method:'POST',token:pa.token,body:{id:crypto.randomUUID(),family_id:famB,name:'Intruder',color:'sun'}});
const wr3=await raw('/rest/v1/family_moments',{method:'POST',token:pa.token,body:{id:crypto.randomUUID(),family_id:famB,child_id:kidB,note:'intruder',minutes:5,kind:'practice',occurred_on:'2026-12-16'}});
const kidAfter=await get('family_children?select=name&id=eq.'+kidB,pb.token);
rec({id:'ADV-04.3',plan:'ADV-04',persona:'parent A vs parent B',surface:'REST writes into family B',expected:'PATCH affects 0 rows, INSERT into family B refused; B child name unchanged',steps:'Parent A: PATCH B child, POST child and moment with family_id=B',actual:`${brief(wr1)} | ${brief(wr2)} | ${brief(wr3)} | B child name now ${S(kidAfter.body)}`,status:(kidAfter.body[0]?.name==='QA Kid B'&&wr2.status>=400&&wr3.status>=400&&!(Array.isArray(wr1.body)&&wr1.body.length))?'PASS':'FAIL',evidence:evid('adv04_writes',{wr1,wr2,wr3,kidAfter}),sev:'S1'});
// existence leak: nonexistent id vs foreign id
const fake=crypto.randomUUID();
const e1=await get('family_children?select=*&id=eq.'+kidB,pa.token), e2=await get('family_children?select=*&id=eq.'+fake,pa.token);
const m1=await rpc('get_fee_invoice',{target_invoice:st.invA2},pa.token), m2=await rpc('get_fee_invoice',{target_invoice:fake},pa.token);
rec({id:'ADV-04.4',plan:'ADV-04',persona:'parent A',surface:'Existence oracle foreign vs nonexistent id',expected:'Responses for a real foreign id and a random id are identical (no count/name/existence leak)',steps:'Compare REST family_children and get_fee_invoice responses for kidB/invA2 vs random uuid',actual:`REST same=${S(e1)===S(e2)}; RPC foreign=${brief(m1)} random=${brief(m2)}`,status:(S(e1)===S(e2)&&m1.status===m2.status&&S(m1.body)===S(m2.body))?'PASS':'FAIL',evidence:evid('adv04_oracle',{m1,m2}),sev:'S3'});
// parent A children list own
const own=await get('family_children?select=id,name',pa.token);
rec({id:'ADV-04.5',plan:'ADV-04',persona:'parent A',surface:'Control: own data readable',expected:'Parent A reads own child (control for denial rows) and only own',steps:'GET family_children as parent A',actual:brief(own),status:(own.body.length===1&&own.body[0].name==='QA Kid A')?'PASS':'FAIL',evidence:evid('adv04_own',own)});
// anon
const anon={};for(const t of ['family_children','parent_families','students','fee_invoices','attendance','observations','parent_feedback_feed','coach_persona','academies','batches','profiles','student_contacts','trial_requests','class_media'])anon[t]=await get(t+'?select=*&limit=5');
const al=Object.entries(anon).filter(([k,r])=>!emptyOrDenied(r)).map(([k])=>k);
rec({id:'ADV-04.6',plan:'ADV-04/03',persona:'anon',surface:'REST 14 tables no JWT',expected:'Anon gets denial/0 rows from every private table',steps:'GET 14 tables with publishable key only',actual:`leaking: ${al.join(',')||'none'}`,status:al.length?'FAIL':'PASS',evidence:evid('adv04_anon',Object.fromEntries(Object.entries(anon).map(([k,r])=>[k,{s:r.status,n:Array.isArray(r.body)?r.body.length:r.body}]))),sev:al.length?'S1':''});

// ---------- ADV-05 academy isolation
const A=st.acadA,B=st.acadB;
const tabs=['batches','students','fee_invoices','trial_requests','enrolments','attendance','class_sessions','observations','student_contacts','academy_payment_settings','academy_staff','visitor_requests','support_cases','broadcast_log','coach_followups','fee_payments','batch_announcements','family_messages'];
const crossRes={};
for(const t of tabs){crossRes['A->B '+t]=await get(t+'?select=*&academy_id=eq.'+B,oa.token);crossRes['B->A '+t]=await get(t+'?select=*&academy_id=eq.'+A,ob.token);}
crossRes['A->B academies']=await get('academies?select=*&id=eq.'+B,oa.token);crossRes['B->A academies']=await get('academies?select=*&id=eq.'+A,ob.token);
const cl=Object.entries(crossRes).filter(([k,r])=>!emptyOrDenied(r)).map(([k])=>k);
rec({id:'ADV-05.1',plan:'ADV-05',persona:'owner A vs owner B',surface:'REST 20 tables x 2 directions with foreign academy_id filter',expected:'Empty/denied for all foreign-academy reads',steps:'Owner A and B each GET each table filtered to the other academy id',actual:`leaking: ${cl.join(',')||'none'} (${Object.keys(crossRes).length} probes)`,status:cl.length?'FAIL':'PASS',evidence:evid('adv05_cross',Object.fromEntries(Object.entries(crossRes).map(([k,r])=>[k,{s:r.status,n:Array.isArray(r.body)?r.body.length:r.body}]))),sev:cl.length?'S1':''});
// unfiltered: owner B sees only own rows
const unf={};for(const t of ['batches','students','fee_invoices','enrolments','observations']){const r=await get(t+'?select=academy_id&limit=1000',ob.token);unf[t]=[...new Set((r.body||[]).map?.(x=>x.academy_id))];}
rec({id:'ADV-05.2',plan:'ADV-05',persona:'owner B',surface:'REST unfiltered reads',expected:'Unfiltered select returns only academy B rows',steps:'Owner B GET 5 tables with no filter; list distinct academy_id',actual:S(unf),status:Object.values(unf).every(a=>a.every(x=>x===B))?'PASS':'FAIL',evidence:evid('adv05_unfiltered',unf),sev:'S1'});
// RPCs with foreign academy
const rp={};
rp.reqs=await rpc('get_coach_parent_requests',{target_academy:B},oa.token);
rp.assist=await rpc('list_assistants',{target_academy:B},oa.token);
rp.fee=await rpc('fee_reconciliation',{target_academy:B},oa.token);
rp.staff=await rpc('list_staff',{target_academy:B},oa.token);
rp.invite=await rpc('issue_parent_link_invite',{target_academy:B,target_student:st.stuB1,guardian_email:'qa-q78-evil@example.test'},oa.token);
rp.saveStu=await rpc('save_student_profile',{target_academy:B,target_student:crypto.randomUUID(),student_name:'Planted Child',age_years:7,guardian_name:'x',guardian_email:'',guardian_phone:'',batch_ids:[st.batchB],student_level:'unassessed'},oa.token);
rp.obs=await rpc('save_observation',{target_academy:B,target_observation:crypto.randomUUID(),expected_revision:0,target_batch:st.batchB,target_session:null,audience_kind:'student',recipient_ids:[st.stuB1],note_text:'planted note',desired_status:'draft'},oa.token);
rp.grant=await rpc('grant_staff_role',{target_academy:B,email_in:'qa-q78-staffcoach@example.test',role_in:'admin',batches_in:[]},oa.token);
const bStu=await get('students?select=name&academy_id=eq.'+B,ob.token), bObs=await get('observations?select=note&academy_id=eq.'+B,ob.token);
const bad=Object.entries(rp).filter(([k,r])=>r.status<400&&!(Array.isArray(r.body)&&r.body.length===0)).map(([k])=>k);
rec({id:'ADV-05.3',plan:'ADV-05',persona:'owner A vs academy B',surface:'RPCs with target_academy = B (reads and writes)',expected:'All 8 RPCs refused or empty; no planted child/note/staff in B',steps:'Owner A calls get_coach_parent_requests, list_assistants, fee_reconciliation, list_staff, issue_parent_link_invite, save_student_profile, save_observation, grant_staff_role for academy B',actual:`succeeded: ${bad.join(',')||'none'}; B students now ${S(bStu.body.map(x=>x.name))}; B observations ${S(bObs.body)}`,status:(bad.length||bStu.body.length!==1||bObs.body.length)?'FAIL':'PASS',evidence:evid('adv05_rpcs',Object.fromEntries(Object.entries(rp).map(([k,r])=>[k,brief(r)]))),sev:'S1'});
const x1=await rpc('get_coach_parent_requests',{target_academy:B},oa.token), x2=await rpc('get_coach_parent_requests',{target_academy:crypto.randomUUID()},oa.token);
rec({id:'ADV-05.4',plan:'ADV-05',persona:'owner A',surface:'Error message oracle (foreign vs nonexistent academy)',expected:'Error for academy B is identical to error for a random academy id (does not reveal B exists)',steps:'Owner A calls get_coach_parent_requests with B vs random uuid; compare',actual:`B=${brief(x1)} | random=${brief(x2)}`,status:(x1.status===x2.status&&S(x1.body)===S(x2.body))?'PASS':'FAIL',evidence:evid('adv05_oracle',{x1,x2}),sev:'S4'});
// control own academy works
const ctl=await get('students?select=name&academy_id=eq.'+A,oa.token);
rec({id:'ADV-05.5',plan:'ADV-05',persona:'owner A',surface:'Control: own academy readable',expected:'Owner A reads own 2 students (control)',steps:'GET students academy A as owner A',actual:S(ctl.body.map(x=>x.name)),status:ctl.body.length===2?'PASS':'FAIL',evidence:''});

// ---------- ADV-18 IDOR ids
const id={};
id.patchBatch=await raw('/rest/v1/batches?id=eq.'+st.batchB,{method:'PATCH',token:oa.token,headers:{Prefer:'return=representation'},body:{name:'HACKED'}});
id.delBatch=await raw('/rest/v1/batches?id=eq.'+st.batchB,{method:'DELETE',token:oa.token,headers:{Prefer:'return=representation'}});
id.upsertBatch=await raw('/rest/v1/batches',{method:'POST',token:oa.token,headers:{Prefer:'resolution=merge-duplicates,return=representation'},body:{id:st.batchB,academy_id:A,name:'STOLEN',room:'x',monthly_fee_paise:1}});
id.insBatch=await raw('/rest/v1/batches',{method:'POST',token:oa.token,body:{id:crypto.randomUUID(),academy_id:B,name:'Planted',room:'x',monthly_fee_paise:1}});
id.addStu=await rpc('add_batch_students',{target_academy:A,target_batch:st.batchB,student_ids:[st.stuA1]},oa.token);
id.addStuB=await rpc('add_batch_students',{target_academy:B,target_batch:st.batchB,student_ids:[st.stuA1]},oa.token);
id.archB=await rpc('archive_batch',{target_batch:st.batchB},oa.token);
id.archS=await rpc('archive_student',{target_student:st.stuB1},oa.token);
id.sess=await rpc('save_class_session',{target_academy:B,target_session:crypto.randomUUID(),target_batch:st.batchB,begins_at:new Date().toISOString(),finishes_at:new Date(Date.now()+3600e3).toISOString(),class_room:'x',class_status:'scheduled'},oa.token);
id.sessMix=await rpc('save_class_session',{target_academy:A,target_session:crypto.randomUUID(),target_batch:st.batchB,begins_at:new Date().toISOString(),finishes_at:new Date(Date.now()+3600e3).toISOString(),class_room:'x',class_status:'scheduled'},oa.token);
id.profile=await rpc('save_student_profile',{target_academy:A,target_student:st.stuB1,student_name:'STOLEN',age_years:8,guardian_name:'x',guardian_email:'',guardian_phone:'',batch_ids:[],student_level:'unassessed'},oa.token);
id.patchStu=await raw('/rest/v1/students?id=eq.'+st.stuB1,{method:'PATCH',token:oa.token,headers:{Prefer:'return=representation'},body:{name:'HACKED'}});
const bAfter=await get('batches?select=name,archived_at&id=eq.'+st.batchB,ob.token), sAfter=await get('students?select=name,archived_at,academy_id&id=eq.'+st.stuB1,ob.token), enAfter=await get('enrolments?select=student_id&academy_id=eq.'+B,ob.token), cs=await get('class_sessions?select=id&academy_id=eq.'+B,ob.token);
const ok=(r)=>r.status>=400||(Array.isArray(r.body)&&r.body.length===0);
const wrote=Object.entries(id).filter(([k,r])=>!ok(r)).map(([k])=>k);
const intact=bAfter.body[0]?.name==='QA Batch B'&&!bAfter.body[0]?.archived_at&&sAfter.body[0]?.name==='QA Child B1'&&!sAfter.body[0]?.archived_at&&enAfter.body.length===1&&cs.body.length===0;
rec({id:'ADV-18.1',plan:'ADV-18',persona:'owner A vs academy B ids',surface:'REST + RPC with academy B batch/student UUIDs',expected:'Every write denied or 0 rows; no existence leak; B data intact',steps:'Owner A: PATCH/DELETE/upsert/insert batch, patch student, add_batch_students, archive_batch/student, save_class_session, save_student_profile using B ids; re-read as owner B',actual:`not-refused: ${wrote.join(',')||'none'}; B intact=${intact} (batch ${S(bAfter.body)}, student ${S(sAfter.body)}, enrolments ${enAfter.body.length}, sessions ${cs.body.length})`,status:(wrote.length||!intact)?'FAIL':'PASS',evidence:evid('adv18_idor',Object.fromEntries(Object.entries(id).map(([k,r])=>[k,brief(r)]))),sev:'S1'});
const idm=Object.fromEntries(Object.entries(id).filter(([k])=>['addStu','archB','archS','sessMix'].includes(k)).map(([k,r])=>[k,brief(r)]));
const fk={};fk.archB=await rpc('archive_batch',{target_batch:crypto.randomUUID()},oa.token);fk.archS=await rpc('archive_student',{target_student:crypto.randomUUID()},oa.token);fk.addStu=await rpc('add_batch_students',{target_academy:A,target_batch:crypto.randomUUID(),student_ids:[st.stuA1]},oa.token);
const same=['archB','archS'].every(k=>id[k].status===fk[k].status&&S(id[k].body)===S(fk[k].body));
rec({id:'ADV-18.2',plan:'ADV-18',persona:'owner A',surface:'Existence oracle on id-based RPCs',expected:'archive_batch / archive_student errors for foreign id equal errors for random id',steps:'Compare responses foreign vs random uuid',actual:`foreign ${S(idm)} random ${S(Object.fromEntries(Object.entries(fk).map(([k,r])=>[k,brief(r)])))}`,status:same?'PASS':'FAIL',evidence:evid('adv18_oracle',{foreign:idm,random:Object.fromEntries(Object.entries(fk).map(([k,r])=>[k,brief(r)]))}),sev:'S4'});
// cross: parent tries coach writes
const pw={};
pw.batch=await raw('/rest/v1/batches?id=eq.'+st.batchA,{method:'PATCH',token:pa.token,headers:{Prefer:'return=representation'},body:{name:'PARENTHACK'}});
pw.rpc=await rpc('archive_batch',{target_batch:st.batchA},pa.token);
pw.invoice=await rpc('create_fee_invoice',{target_academy:A,target_invoice:crypto.randomUUID(),target_enrolment:st.enrA1,month_start:'2026-11-01',due_date:'2026-11-10',expected_fee_paise:1},pa.token);
const bA=await get('batches?select=name,archived_at&id=eq.'+st.batchA,oa.token);
rec({id:'ADV-18.3',plan:'ADV-18',persona:'parent A',surface:'Coach-only writes by a parent JWT',expected:'Parent cannot patch/archive batch or create invoice; batch intact',steps:'Parent A: PATCH batch, archive_batch, create_fee_invoice for academy A',actual:Object.entries(pw).map(([k,r])=>k+':'+brief(r)).join(' | ')+' | batch '+S(bA.body),status:(Object.values(pw).every(ok)&&bA.body[0]?.name==='QA Batch A'&&!bA.body[0]?.archived_at)?'PASS':'FAIL',evidence:evid('adv18_parent',pw),sev:'S1'});

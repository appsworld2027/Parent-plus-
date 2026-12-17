import {load,save,rpc,get,http,rec,short,signin,sleep,PW,URL_,KEY} from './lib.mjs';
import crypto from 'node:crypto';
const s=load();const A=s.ownera,B=s.ownerb,F=s.flagoff;
const enr=(await get('enrolments?select=id&batch_id=eq.'+A.batch,A.token)).body[0].id;s.ownera.enr=enr;save(s);
// 6323
const mk=(exp,m)=>http('/rest/v1/rpc/create_fee_invoice',{body:{target_academy:A.academy,target_invoice:crypto.randomUUID(),target_enrolment:enr,month_start:m,due_date:m.slice(0,8)+'10',expected_fee_paise:exp},token:A.token,timeout:60000});
const c=await mk(100000,'2027-02-01');const w=await mk(1,'2027-03-01');
rec('QA-DEF-6323',w.status===400&&w.ms<5000?'FIXED ON THIS BUILD':(w.status===599||w.ms>20000||w.status>=500?'STILL FAILS':'STILL FAILS'),`control valid fee: HTTP ${c.status} in ${c.ms}ms; tampered expected_fee_paise=1: HTTP ${w.status} in ${w.ms}ms body ${short(w.body,100)}`,{surface:'create_fee_invoice RPC',evidence:'scripts/a1.mjs output'});
// 6324
for(const [n,h] of [['anon',{}],['parentJWT',{authorization:'Bearer '+(await signin('parenta')).token}],['otherCoachJWT',{authorization:'Bearer '+B.token}]]){
 const r=await http('/functions/v1/voice-retention',{body:{},headers:h,timeout:40000});
 rec('QA-DEF-6324-'+n,r.status===200?'STILL FAILS':'FIXED ON THIS BUILD',`voice-retention as ${n}: HTTP ${r.status} ${short(r.body,120)}`,{surface:'Edge Function voice-retention',steps:'POST /functions/v1/voice-retention {} as '+n,expected:'401/403 for anon, parent, other coach'});}
// 6325
const p0=await rpc('set_fee_plan',{target_academy:A.academy,target_batch:A.batch,new_fee_paise:0,from_day:'2027-01-01',plan_request:crypto.randomUUID()},A.token);
rec('QA-DEF-6325',p0.status>=400?'FIXED ON THIS BUILD':'STILL FAILS',`set_fee_plan 0: HTTP ${p0.status} ${short(p0.body,120)}`,{surface:'set_fee_plan RPC'});
// 6326
const cc={};let ms=0;const t0=Date.now();for(let i=0;i<40;i++){const x=await rpc('claim_parent_link',{invite_code:crypto.randomBytes(32).toString('hex'),target_child:A.student},(await signin('parentb')).token);cc[x.status+' '+short(x.body,60)]=(cc[x.status+' '+short(x.body,60)]||0)+1;}
rec('QA-DEF-6326',Object.keys(cc).some(k=>k.startsWith('429')||/lock|too many|attempt/i.test(k))?'FIXED ON THIS BUILD':'STILL FAILS',`40 wrong claim codes: ${JSON.stringify(cc)} in ${Date.now()-t0}ms`,{surface:'claim_parent_link RPC'});
// 6328 persona
const sv=await rpc('coach_persona_save',{patch:{displayName:'QA Flagoff',primary:'maths'}},F.token);
const pa=await http('/rest/v1/coach_persona?user_id=eq.'+F.uid,{method:'PATCH',body:{prefs:{space:true,primary:'maths'}},token:F.token,headers:{Prefer:'return=representation'}});
const g=await get('coach_persona?select=prefs&user_id=eq.'+F.uid,F.token);
rec('QA-DEF-6328',JSON.stringify(g.body).includes('"space":true')?'STILL FAILS':'FIXED ON THIS BUILD',`persona save ${sv.status} ${short(sv.body,80)}; PATCH prefs.space=true HTTP ${pa.status} ${short(pa.body,120)}; GET prefs ${short(g.body,160)}`,{surface:'coach_persona REST'});
// 6329 capacity
const ids=[];for(let i=0;i<4;i++){const st=crypto.randomUUID();await rpc('save_student_profile',{target_academy:A.academy,target_student:st,student_name:'QA Q110 Cap '+i,age_years:8,guardian_name:'G',guardian_email:null,guardian_phone:'9000000002',batch_ids:[],student_level:'unassessed'},A.token);ids.push(st);}
const rs=[];for(const st of ids)rs.push(await rpc('add_batch_students',{target_academy:A.academy,target_batch:A.batch,student_ids:[st]},A.token));
const par=await Promise.all(ids.map(()=>null));
const cnt=(await get('enrolments?select=id&batch_id=eq.'+A.batch,A.token)).body.length;
rec('QA-DEF-6329',cnt<=2?'FIXED ON THIS BUILD':'STILL FAILS',`capacity 2, original child + 4 adds: statuses ${rs.map(r=>r.status).join(',')} ${short(rs[3].body,100)}; enrolments now ${cnt}`,{surface:'add_batch_students RPC'});
// 6331 revoked
const e='qa-q110-revoke@example.test';await http('/auth/v1/signup',{body:{email:e,password:PW}});const tk=(await http('/auth/v1/token?grant_type=password',{body:{email:e,password:PW}})).body;
const lo=await http('/auth/v1/logout?scope=global',{method:'POST',token:tk.access_token});
const w2=await rpc('coach_persona_save',{patch:{displayName:'QA Revoked'}},tk.access_token);
rec('QA-DEF-6331',w2.status>=400?'FIXED ON THIS BUILD':'STILL FAILS',`global logout HTTP ${lo.status}; write with old token HTTP ${w2.status} ${short(w2.body,100)}`,{surface:'auth session revoke'});
// 6332/6333
const names={rlo:'\u202EAarav QA',zwj:'Aa\u200Drav QA',zwsp:'Aa\u200Brav QA',cyr:'\u0410arav QA',full:'\uFF21arav QA'};const stored={};
for(const [k,n] of Object.entries(names)){const st=crypto.randomUUID();const r=await rpc('save_student_profile',{target_academy:A.academy,target_student:st,student_name:n,age_years:8,guardian_name:'G',guardian_email:null,guardian_phone:'9000000003',batch_ids:[],student_level:'unassessed'},A.token);const g=await get('students?select=name&id=eq.'+st,A.token);stored[k]=r.status+':'+JSON.stringify(g.body[0]?.name||short(r.body,60));}
const bad=Object.values(stored).filter(v=>/[\u200B-\u200F\u202A-\u202E\u0410\uFF21]/.test(JSON.parse(v.split(/:(.+)/)[1]||'""')||''));
rec('QA-DEF-6332',bad.length?'STILL FAILS':'FIXED ON THIS BUILD',`stored: ${JSON.stringify(stored)}`,{surface:'save_student_profile RPC'});
const d1=await rpc('coach_persona_save',{patch:{displayName:'\u202EAcme Coach'}},F.token);const d2=await rpc('coach_persona_save',{patch:{displayName:'Coa\u200Dch Zed'}},F.token);
const gd=await get('coach_persona?select=display_name,prefs&user_id=eq.'+F.uid,F.token);
rec('QA-DEF-6333',/[\u200B-\u200F\u202A-\u202E]/.test(JSON.stringify(gd.body))?'STILL FAILS':'FIXED ON THIS BUILD',`save1 ${d1.status} ${short(d1.body,80)}; save2 ${d2.status} ${short(d2.body,80)}; read ${short(gd.body,150)} codepoints ${[...JSON.stringify(gd.body)].filter(c=>/[\u200B-\u200F\u202A-\u202E]/.test(c)).length}`,{surface:'coach_persona_save RPC'});
// 6342
const cs={};for(let i=0;i<45;i++){const r=await http('/auth/v1/token?grant_type=password',{body:{email:'qa-q110-ownera@example.test',password:'wrong-'+i+'-Xx!'}});cs[r.status]=(cs[r.status]||0)+1;}
rec('QA-DEF-6342',cs[429]?'FIXED ON THIS BUILD':'STILL FAILS',`45 wrong-password sign-ins: ${JSON.stringify(cs)}`,{surface:'auth/v1/token'});
// 6334
const rr=await Promise.all(Array.from({length:100},(_,i)=>http('/rest/v1/rpc/record_page_event_by_ref',{body:{p_ref:'qa-q110-none'+(i%3),p_kind:'view'}})));const co={};rr.forEach(r=>co[r.status]=(co[r.status]||0)+1);
rec('QA-DEF-6334',co[429]?'FIXED ON THIS BUILD':'STILL FAILS',`100 parallel record_page_event_by_ref: ${JSON.stringify(co)}`,{surface:'public RPC throttle'});

import {load,save,rpc,get,out,http,signin,KEY,URL_} from './lib.mjs';
import crypto from 'node:crypto';
const s=load();const A=s.ownerA,B=s.ownerB,PA=s.parentA,PB=s.parentB;
const st=await signin('staffC');s.staffC=st;save(s);
const ok=r=>r.status>=400||(Array.isArray(r.body)&&r.body.length===0)||r.body===null;
// 04.3 parentA vs family B child
let r=await http('/rest/v1/family_children?id=eq.'+PB.child,{method:'PATCH',body:{name:'HACKED'},token:PA.token,headers:{Prefer:'return=representation'}});
let r2=await http('/rest/v1/family_children',{body:{id:crypto.randomUUID(),family_id:PB.family,name:'inj',born_on:'2018-01-01',color:'sky'},token:PA.token,headers:{Prefer:'return=minimal'}});
let chk=await get('family_children?select=name&id=eq.'+PB.child,PB.token);
out('V-ADV-04.3',ok(r)&&r2.status>=400&&chk.body[0].name!=='HACKED'?'PASS':'FAIL',`patch ${r.status} ${JSON.stringify(r.body).slice(0,40)}; insert ${r2.status}; B child ${JSON.stringify(chk.body)}`);
// 05.2 owner B unfiltered selects
const res={};for(const t of ['batches','students','enrolments','fee_invoices','academies']){const g=await get(t+'?select=academy_id,id',B.token);res[t]=g.status+':'+(Array.isArray(g.body)?[...new Set(g.body.map(x=>x.academy_id??x.id))].join('|'):'x');}
out('V-ADV-05.2',Object.values(res).every(v=>!v.includes(A.academy))?'PASS':'FAIL',JSON.stringify(res)+' (B='+B.academy+')');
// 18.1 / 18.3 parent write denials on A
const w=[];
w.push(['patch batch',await http('/rest/v1/batches?id=eq.'+A.batch,{method:'PATCH',body:{name:'x'},token:PA.token,headers:{Prefer:'return=representation'}})]);
w.push(['rpc invoice',await rpc('create_fee_invoice',{target_academy:A.academy,target_invoice:crypto.randomUUID(),target_enrolment:s.enr,month_start:'2027-04-01',due_date:'2027-04-10',expected_fee_paise:100000},PA.token)]);
w.push(['rpc student',await rpc('save_student_profile',{target_academy:A.academy,target_student:crypto.randomUUID(),student_name:'inj',age_years:8,guardian_name:'x',guardian_email:null,guardian_phone:'9000000086',batch_ids:[A.batch],student_level:'unassessed'},PA.token)]);
w.push(['rpc ownerB->A student',await rpc('save_student_profile',{target_academy:A.academy,target_student:crypto.randomUUID(),student_name:'inj',age_years:8,guardian_name:'x',guardian_email:null,guardian_phone:'9000000086',batch_ids:[A.batch],student_level:'unassessed'},B.token)]);
out('V-ADV-18.1/18.3',w.every(([n,x])=>ok(x))?'PASS':'FAIL',w.map(([n,x])=>n+':'+x.status+(ok(x)?'':'!!')).join('; '));
// 04.2b invoice isolation
const inv=s.inv;
const a1=await rpc('get_fee_invoice',{target_academy:A.academy,target_invoice:inv},PB.token);
const a2=await rpc('get_fee_payment_target',{target_invoice:inv},PB.token);
const a3=await rpc('get_fee_invoice',{target_academy:B.academy,target_invoice:inv},B.token);
const a4=await rpc('get_fee_invoice',{target_academy:A.academy,target_invoice:crypto.randomUUID()},PB.token);
out('V-ADV-04.2b/04.4',(a1.body===null||a1.status>=400)&&a2.status>=400&&a3.body===null?'PASS':'FAIL',`parentB get_fee_invoice(A) ${a1.status} ${JSON.stringify(a1.body).slice(0,40)}; target ${a2.status}; ownerB w/ own academy ${a3.status} ${JSON.stringify(a3.body).slice(0,30)}; random id ${a4.status} ${JSON.stringify(a4.body).slice(0,30)}`);
// 45.4 / 45.5 staff coach
const g=await rpc('grant_staff_role',{target_academy:A.academy,email_in:st.email,role_in:'coach',batches_in:[A.batch]},A.token);out('staff grant(ctl)',g.status,g.body);
const sc=[];
sc.push(['grant',await rpc('grant_staff_role',{target_academy:A.academy,email_in:PA.email,role_in:'admin',batches_in:[]},st.token)]);
sc.push(['invoice',await rpc('create_fee_invoice',{target_academy:A.academy,target_invoice:crypto.randomUUID(),target_enrolment:s.enr,month_start:'2027-05-01',due_date:'2027-05-10',expected_fee_paise:100000},st.token)]);
sc.push(['archive',await rpc('archive_batch',{target_academy:A.academy,target_batch:A.batch},st.token)]);
sc.push(['pay',await rpc('record_manual_fee_payment',{target_academy:A.academy,target_invoice:inv,payment_amount:100,payment_request:crypto.randomUUID()},st.token)]);
sc.push(['invite',await rpc('create_assistant_invite',{target_academy:A.academy,batch_ids:[A.batch],valid_days:7},st.token)]);
sc.push(['revoke',await rpc('revoke_staff_role',{target_academy:A.academy,target_staff:st.uid},st.token)]);
out('V-ADV-45.4/45.5',sc.every(([n,x])=>x.status>=400)?'PASS':'FAIL',sc.map(([n,x])=>n+':'+x.status+' '+JSON.stringify(x.body).slice(0,40)).join('; '));
// anon
const tb=[];for(const t of ['coach_pages','coach_page_snapshots','coach_faq_published','coach_page_removals','coach_page_daily_stats','product_events']){const x=await get(t+'?select=*&limit=3');tb.push(t+':'+x.status);}
const pe=await http('/rest/v1/product_events',{body:{user_id:A.uid,event:'x'},headers:{Prefer:'return=minimal'}});
out('V-ADV-06.4/23.3',tb.every(x=>/:(401|403|404)/.test(x))&&pe.status>=400?'PASS':'FAIL',tb.join(' ')+' insert '+pe.status);
// 22.6b persona write cross
const pw=await http('/rest/v1/coach_persona?user_id=eq.'+A.uid,{method:'PATCH',body:{display_name:'HACK'},token:B.token,headers:{Prefer:'return=representation'}});
const pa=await get('coach_persona?select=display_name',A.token);
out('V-ADV-22.6b',ok(pw)&&pa.body[0].display_name!=='HACK'?'PASS':'FAIL',`patch ${pw.status} ${JSON.stringify(pw.body).slice(0,50)}; A=${JSON.stringify(pa.body)}`);
// 08.2 storage sign
const path=s.mediaPath;const sign=async t=>{const x=await fetch(`${URL_}/storage/v1/object/sign/parentplus-class-media/${path}`,{method:'POST',headers:{apikey:KEY,'content-type':'application/json',...(t?{authorization:'Bearer '+t}:{})},body:JSON.stringify({expiresIn:60})});return x.status};
out('V-ADV-08.2/08.3 (media not handed off)',[await sign(PB.token),await sign(PA.token),await sign(B.token),await sign(null)].every(c=>c>=400)?'PASS':'FAIL',`parentB ${await sign(PB.token)} linkedParentA-not-handed ${await sign(PA.token)} ownerB ${await sign(B.token)} anon ${await sign(null)}`);
const lst=await fetch(`${URL_}/storage/v1/object/list/parentplus-class-media`,{method:'POST',headers:{apikey:KEY,authorization:'Bearer '+PB.token,'content-type':'application/json'},body:JSON.stringify({prefix:A.academy+'/',limit:10})});
out('V-ADV-47.5',(await lst.json()).length===0?'PASS':'FAIL','parentB list A media folder status '+lst.status);

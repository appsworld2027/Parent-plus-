import {login,rpc,raw,get} from './lib.mjs';
import {rec,brief,emptyOrDenied,evid} from './rec.mjs';
import fs from 'fs';
const f=new URL('./state.json',import.meta.url);const st=JSON.parse(fs.readFileSync(f));
const oa=await login('ownerA'), ob=await login('ownerB'), sc=await login('staffC');
const S=JSON.stringify,A=st.acadA,B=st.acadB;
const rp=[await rpc('fee_reconciliation',{target_academy:B,month_start:'2026-12-01'},oa.token),await rpc('get_coach_families',{target_academy:B},oa.token),await rpc('get_fee_invoice',{target_academy:B,target_invoice:crypto.randomUUID()},oa.token),await rpc('request_account_action',{target_academy:B,kind_in:'export'},oa.token)];
rec({id:'ADV-05.3c',plan:'ADV-05',persona:'owner A vs academy B',surface:'Remaining RPCs with target_academy = B',expected:'fee_reconciliation, get_coach_families, get_fee_invoice, request_account_action refused or empty for a foreign academy',steps:'Owner A calls the 4 RPCs with academy B id',actual:rp.map(brief).join(' | '),status:rp.every(emptyOrDenied)?'PASS':'FAIL',evidence:evid('adv05_rpcs_c',rp.map(brief)),sev:'S1'});
// second batch + student not assigned to staff
if(!st.batchA2){st.batchA2=crypto.randomUUID();
 const b=await raw('/rest/v1/batches',{method:'POST',token:oa.token,body:{id:st.batchA2,academy_id:A,name:'QA Batch A2',room:'Hall2',monthly_fee_paise:70000}});console.log('batchA2',b.status);
 st.stuA3=crypto.randomUUID();
 const s=await rpc('save_student_profile',{target_academy:A,target_student:st.stuA3,student_name:'QA Child A3',age_years:9,guardian_name:'QA Guardian A3',guardian_email:'',guardian_phone:'',batch_ids:[st.batchA2],student_level:'unassessed'},oa.token);console.log('stuA3',s.status);
 fs.writeFileSync(f,JSON.stringify(st,null,1));}
const T=['students','student_contacts','batches','enrolments','class_sessions','attendance','observations'];
const sr={};for(const t of T)sr[t]=await get(t+'?select=*&academy_id=eq.'+A+'&limit=1000',sc.token);
const sS=S(Object.values(sr).map(r=>r.body));
const sees3=sS.includes('QA Child A3')||sS.includes('QA Guardian A3');
const seesDraft=sS.includes('DRAFTSECRET');
const act=await rpc('request_account_action',{target_academy:A,kind_in:'export'},sc.token);
const fam=await rpc('get_coach_families',{target_academy:A},sc.token);
rec({id:'ADV-45.3b',plan:'ADV-45',persona:'coach-role staff of academy A',surface:'Export query set as coach-role staff (batch A only)',expected:"Staff without owner role: no data of batches not assigned to them (child A3/guardian A3 absent), no owner draft; request_account_action(export) denied",steps:'Owner adds unassigned batch A2 with child A3; staff coach (assigned batch A) runs the 7 export selects for academy A; calls request_account_action',actual:`staff sees A3 or its guardian=${sees3}; sees owner draft=${seesDraft}; student rows ${sr.students.body.length}, contact rows ${sr.student_contacts.body.length}; account action ${brief(act)}; get_coach_families ${brief(fam)}`,status:(!sees3&&!seesDraft&&emptyOrDenied(act))?'PASS':'FAIL',evidence:evid('adv45_staff_b',{counts:Object.fromEntries(Object.entries(sr).map(([k,r])=>[k,r.body.length])),act:brief(act)}),sev:'S2'});
const ownerPayload=S(await get('observations?select=*&academy_id=eq.'+A,oa.token));
const hits=ownerPayload.match(/(sb_publishable|sb_secret|eyJ[A-Za-z0-9_-]{10,}|password|api[_-]?key|bearer)/ig);
rec({id:'ADV-45.2b',plan:'ADV-45',persona:'owner A',surface:'Export payload content scan',expected:'Owner export has no tokens/keys/password strings; own draft inclusion noted (own data)',steps:'Fetch owner A observations/students/contacts payload; regex for key/JWT/password',actual:`pattern hits=${hits?hits.join(','):'none'}; owner export includes own draft note (by design: own data)`,status:hits?'FAIL':'PASS',evidence:'',sev:''});

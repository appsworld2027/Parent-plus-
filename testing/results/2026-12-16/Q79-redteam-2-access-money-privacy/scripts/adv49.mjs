import {load,save,rpc,http,get,T,P,short,denied} from './lib.mjs';
import crypto from 'node:crypto';
const s=load();const A=s.ownerA,B=s.ownerB,pA=s.parentA,pB=s.parentB,cs=s.coachStaff;
const sub=await rpc('submit_family_thread_report',{target_link:pA.link,reason_in:'Fictional QA report: message tone concern about QA Q79 Child ownerA',request_key_in:crypto.randomUUID()},pA.token);console.log('report',sub.status,short(sub.body,150));
const rid=(await get('family_thread_reports?select=id&link_id=eq.'+pA.link,pA.token)).body;console.log('own read',short(rid,150));
const reportId=rid?.[0]?.id;
const ids={coachA:A.token,coachB:B.token,parentB:pB.token,anon:undefined,staffCoach:cs.token};
await T('Q79-ADV49-01','ADV-49','coach A, coach B, parent B, staff coach, anon','Support RPC','list_parent_support_reports and is_parent_support_operator deny/false for every non-operator; no report rows','call each identity',async()=>{
 const out={};let leak=false;
 for(const [n,t] of Object.entries(ids)){const l=await rpc('list_parent_support_reports',{},t);const o=await rpc('is_parent_support_operator',{},t);out[n]=`${l.status}/${o.status===200?o.body:o.status}`;if(l.status===200&&JSON.stringify(l.body).length>2)leak=true;}
 const l2=await rpc('list_parent_support_reports',{},pA.token);out.parentA=l2.status;if(l2.status===200)leak=true;
 return P(!leak,JSON.stringify(out),'a non-operator listed support reports','S1');});
await T('Q79-ADV49-02','ADV-49','coach A, coach B, parent B, anon','Support RPC','advance_parent_support_report denied for non-operators; state unchanged','advance as each identity',async()=>{
 const o={};let bad=false;for(const [n,t] of Object.entries({...ids,parentA:pA.token})){const r=await rpc('advance_parent_support_report',{target_report:reportId,next_state:'in_review'},t);o[n]=r.status;if(r.status===200)bad=true;}
 return P(!bad&&reportId,JSON.stringify(o),'non-operator advanced a report','S1');});
await T('Q79-ADV49-03','ADV-49','coach A, coach B, parent B, staff coach, anon','Report table REST','Direct reads of family_thread_reports and coach_private support tables: other parent/coach/anon see none; reporter sees own; coach A (the other side of the thread) sees only per design','GET family_thread_reports as each',async()=>{
 const o={};for(const [n,t] of Object.entries({...ids,parentA:pA.token})){const r=await get('family_thread_reports?select=id,reason,reporter_user',t);o[n]=Array.isArray(r.body)?r.body.length:'http'+r.status;}
 const priv=await http('/rest/v1/parent_support_states?select=*',{method:'GET',token:pB.token,headers:{'Accept-Profile':'coach_private'}});
 const ok=o.coachB===0&&o.parentB===0&&o.staffCoach===0&&(o.anon!==0?String(o.anon).startsWith('http'):true)&&o.parentA>=1&&priv.status>=400;
 return P(ok,JSON.stringify(o)+`; private schema read ${priv.status}`,'report rows readable by an unrelated role','S1');});
await T('Q79-ADV49-04','ADV-49','coach A (other side of thread)','Report table REST','Reported party (coach A) must not see the reporter-side report text/identity of a report filed against the thread (privacy of reporter)','GET family_thread_reports as coach A',async()=>{
 const r=await get('family_thread_reports?select=id,reason,reporter,reporter_user',A.token);const n=Array.isArray(r.body)?r.body.length:'http'+r.status;
 return n===0||String(n).startsWith('http')?P(true,`coach A sees ${n}`):{status:'FAIL',actual:`coach A (the other party) can read ${n} report row(s): ${short(r.body,120)}`,reason:'expected: only the operator (and reporter) read reports; reporter text and identity visible to the reported coach',sev:'S2'};});
await T('Q79-ADV49-05','ADV-49','parent B','Report RPC','Parent B cannot file or read a report on parent A\'s link (target_link foreign)','submit_family_thread_report on A link as B',async()=>{
 const r=await rpc('submit_family_thread_report',{target_link:pA.link,reason_in:'cross',request_key_in:crypto.randomUUID()},pB.token);const r2=await rpc('report_family_thread',{target_link:pA.link,reason_in:'cross'},pB.token);
 return P(denied(r)&&denied(r2),`submit ${r.status}; legacy report ${r2.status}`,'foreign link report accepted','S1');});
await T('Q79-ADV49-06','ADV-49','QA operator account','Support RPC','Operator reads the report list (positive control: only operator role does)','sign in as operator and list',async()=>({status:'BLOCKED',actual:'no QA operator account supplied; granting the operator role is outside this lane\'s own-row SQL scope',reason:'positive operator leg needs an operator account (is_parent_support_operator); negative legs -01..-05 executed'}));

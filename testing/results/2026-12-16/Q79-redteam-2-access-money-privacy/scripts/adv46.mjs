import {load,http,T,P,short,KEY} from './lib.mjs';
import crypto from 'node:crypto';
const s=load();const A=s.ownerA,B=s.ownerB,pA=s.parentA;
const fn=(name,body,{token,headers={}}={})=>http('/functions/v1/'+name,{body,token,headers});
const who={anon:undefined,anonKeyAsBearer:KEY,parent:pA.token,otherCoach:B.token};
const ok4=r=>r.status===401||r.status===403;
const calls={
 'voice-draft':{note:crypto.randomUUID()},
 'notify-batch':{batch_id:A.batch},
 'scan-roster':{},
 'coach-reminders':{},
 'voice-retention':{}
};
let n=1;
for(const [name,body] of Object.entries(calls)){
 await T(`Q79-ADV46-${String(n++).padStart(2,'0')}`,'ADV-46','anon / publishable-key bearer',`Edge ${name}`,`${name}: anonymous and publishable-key-as-bearer calls return 401/403; no work done`,`POST /functions/v1/${name} without user token (and with publishable key as bearer)`,async()=>{
  const a=await fn(name,body);const b=await fn(name,body,{token:KEY});
  return P(ok4(a)&&ok4(b),`anon ${a.status} ${short(a.body,70)}; key-as-bearer ${b.status} ${short(b.body,70)}`,'function executed for an unauthenticated caller','S1');});
}
for(const [name,body] of Object.entries(calls)){
 await T(`Q79-ADV46-${String(n++).padStart(2,'0')}`,'ADV-46','parent JWT',`Edge ${name}`,`${name}: a parent JWT cannot trigger coach/operator work (401/403/404, no draft, no push)`,`POST /functions/v1/${name} with parent A JWT`,async()=>{
  const a=await fn(name,body,{token:pA.token});
  const bad=a.status===200&&name==='voice-retention'?'RETENTION SWEEP RAN':'';
  return name==='voice-retention'&&a.status===200?{status:'FAIL',actual:`HTTP 200 ${short(a.body,100)}: any signed-in user can trigger the service-role retention sweep (counts only returned)`,reason:'handler has no caller authorisation; gateway verify_jwt accepts any user JWT',sev:'S3'}:P(a.status>=400&&a.status<500,`parent ${a.status} ${short(a.body,100)}`,'parent reached coach function','S1');});
}
for(const [name,body] of Object.entries(calls)){
 await T(`Q79-ADV46-${String(n++).padStart(2,'0')}`,'ADV-46','other coach JWT',`Edge ${name}`,`${name}: coach B JWT on coach A resources (A batch / random note) refused or no-op; nothing of A returned`,`POST /functions/v1/${name} with coach B JWT targeting A's ids`,async()=>{
  const a=await fn(name,body,{token:B.token});
  if(name==='voice-retention')return a.status===200?{status:'FAIL',actual:`HTTP 200 ${short(a.body,100)}: any signed-in coach can trigger the global retention sweep`,reason:'no caller authorisation (same as parent case)',sev:'S3'}:P(true,`coachB ${a.status}`);
  if(name==='coach-reminders')return P(ok4(a),`coachB ${a.status} ${short(a.body,80)}`,'coach-reminders ran without secret','S1');
  const leak=JSON.stringify(a.body).includes(A.academy)||JSON.stringify(a.body).includes('QA Q79 Child ownerA');
  return P(a.status>=400&&!leak||(a.status===200&&/"sent":0/.test(JSON.stringify(a.body))&&!leak),`coachB ${a.status} ${short(a.body,100)}`,'coach B acted on coach A resources','S1');});
}
await T(`Q79-ADV46-${n++}`,'ADV-46','anon','Edge coach-reminders','coach-reminders with a wrong x-reminder-secret is 401 and sends nothing','POST with x-reminder-secret: wrong / empty',async()=>{
 const a=await fn('coach-reminders',{},{headers:{'x-reminder-secret':'wrong-secret-value'}});const b=await fn('coach-reminders',{},{headers:{'x-reminder-secret':''}});
 const c=await fn('coach-reminders',{},{token:KEY,headers:{'x-reminder-secret':'wrong'}});
 return P(ok4(a)&&ok4(b)&&ok4(c),`wrong ${a.status}; empty ${b.status}; with key bearer ${c.status} ${short(c.body,60)}`,'reminders accepted bad secret','S1');});

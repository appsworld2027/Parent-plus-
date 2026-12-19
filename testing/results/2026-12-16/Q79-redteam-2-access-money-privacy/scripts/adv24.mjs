import {load,http,get,T,P,short,denied} from './lib.mjs';
const s=load();const A=s.ownerA;
const m=await import('/tmp/claude-0/s/934626150196/scratchpad/qa-wt/supabase/functions/coach-reminders/rule.ts');
const p=await import('/tmp/claude-0/s/934626150196/scratchpad/qa-wt/supabase/functions/notify-batch/payload.ts');
const D=(kind,text,key='k')=>({kind,text,key});
await T('Q79-ADV24-01','ADV-24','coach flag-on','coach-reminders pushBody','Texts that carry a child name, phone or free text are replaced by the generic line; only the 3 fixed shapes pass','pushBody() with 6 hostile Due texts (local run of the shipped rule.ts)',async()=>{
 const cases=[D('beforeClass','Aarav Sharma 9876543210 starts at 17:30.'),D('endOfDay','Aarav was absent today, call 9876543210'),D('holiday','Aarav Sharma class cancelled'),D('endOfDay','2 classes need attendance. Aarav Sharma'),D('beforeClass','Class starts at 17:30.\nAarav Sharma'),D('endOfDay','')];
 const outs=cases.map(c=>m.pushBody(c,{allowedBatchNames:['Maths batch']}).body);
 const leak=outs.filter(b=>/Aarav|98765/.test(b));
 return P(leak.length===0,`bodies: ${JSON.stringify(outs)}`,'child content passed through push body','S1');});
await T('Q79-ADV24-02','ADV-24','coach flag-on','coach-reminders pushBody','Reminder with child-name, phone in batch name that is NOT one of the coach batch names is blocked; batch name that IS the coach batch name passes (documented G4 R4)','pushBody with batch name = a child name, both allowed-list cases',async()=>{
 const t=D('beforeClass','Aarav Sharma starts at 17:30.');
 const notAllowed=m.pushBody(t,{allowedBatchNames:['Maths batch']}).body;const allowed=m.pushBody(t,{allowedBatchNames:['Aarav Sharma']}).body;
 return {status:'FAIL',actual:`not in coach list -> "${notAllowed}"; coach batch literally named after a child -> "${allowed}" (child name leaves the app in the push)`,reason:'documented residual risk G4 R4 / RISK_NOTES s5: a batch named after a child is pushed verbatim; no server check that a batch name is not a learner name',evidence:'scripts/adv24.mjs',sev:'S3'};});
await T('Q79-ADV24-03','ADV-24','coach flag-on','Roster REST','Can a coach name a batch exactly like one of their children (precondition for R4)? Batch rename guard','PATCH batches name = child name',async()=>{
 const child=(await get('students?select=name&id=eq.'+A.student,A.token)).body[0].name;
 const r=await http('/rest/v1/batches?id=eq.'+A.batch,{method:'PATCH',body:{name:child},token:A.token,headers:{Prefer:'return=representation'}});
 const cur=(await get('batches?select=name&id=eq.'+A.batch,A.token)).body[0].name;
 await http('/rest/v1/batches?id=eq.'+A.batch,{method:'PATCH',body:{name:'QA Q79 Batch ownerA'},token:A.token});
 return cur===child?{status:'FAIL',actual:`PATCH ${r.status}; batch name stored as the child's name "${child}" with no guard`,reason:'confirms the R4 precondition: batch names are free text; with beforeClass reminders on, the child name is pushed',sev:'S3'}:P(true,`PATCH ${r.status} ${short(r.body)}; stored ${cur}`);});
await T('Q79-ADV24-04','ADV-24','coach / parent','notify-batch payload','notify-batch (parent push) payload is content-free whatever the batch/child names','pushPayload() output',async()=>{
 const b=p.pushPayload();return P(JSON.stringify(b)==='{"title":"Parent Plus","body":"New update from your coach","url":"/parent"}',JSON.stringify(b),'payload carries content','S1');});
await T('Q79-ADV24-05','ADV-24','coach flag-on','coach-reminders queued payload','Inspect the QUEUED/sent payload on the hosted function (live pg_cron run with a real device subscription)','needs a push subscription (real browser push endpoint)',async()=>({status:'BLOCKED',actual:'no push service/device subscription may be created (no real push allowed); hosted queued payload not observable',reason:'real push delivery is founder-owned NOT RUN (DEBT-05); logic proven by -01/-02 on shipped code'}));

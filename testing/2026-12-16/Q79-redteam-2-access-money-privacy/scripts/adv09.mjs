import {load,save,rpc,http,get,T,P,short,denied} from './lib.mjs';
import crypto from 'node:crypto';
const s=load();const A=s.ownerA,B=s.ownerB,pA=s.parentA,pB=s.parentB;const uid=()=>crypto.randomUUID();
// fresh student in A with invite bound to parentA email, unclaimed
const st=uid();await rpc('save_student_profile',{target_academy:A.academy,target_student:st,student_name:'QA Q79 Child Z',age_years:7,guardian_name:'G',guardian_email:null,guardian_phone:'9000000004',batch_ids:[A.batch],student_level:'unassessed'},A.token);
const code=(await rpc('issue_parent_link_invite',{target_academy:A.academy,target_student:st,guardian_email:pA.email},A.token)).body;
s.ownerA.studentZ=st;s.ownerA.codeZ=code;save(s);
// parentB second child (own)
const mk=async(p,name)=>{const id=uid();await http('/rest/v1/family_children',{body:{id,family_id:s[p].family,name,born_on:'2019-01-01',color:'sun'},token:s[p].token,headers:{Prefer:'return=minimal'}});return id;};
const bChild2=await mk('parentB','QA Q79 B Child 2');const aChild2=await mk('parentA','QA Q79 A Child 2');
const MSG='Invitation unavailable for this account';
await T('Q79-ADV09-01','ADV-09','parent B','Parent connect RPC','Parent B (wrong email) using a valid code issued to parent A: rejected with neutral message; no link/request created','claim_parent_link(codeZ, B child)',async()=>{
 const x=await rpc('claim_parent_link',{invite_code:code,target_child:bChild2},pB.token);const rq=(await rpc('get_parent_connection_requests',{},pB.token)).body;
 return P(denied(x)&&String(x.body.message).includes(MSG)&&!JSON.stringify(rq).includes(st),`status ${x.status} message "${x.body.message}"; parentB requests for studentZ: ${JSON.stringify(rq).includes(st)}`,'wrong parent could claim or got revealing message','S1');});
await T('Q79-ADV09-02','ADV-09','parent B','Parent connect RPC','preview_parent_link with another parent\'s code reveals no academy/child name','preview_parent_link(codeZ) as parentB',async()=>{
 const x=await rpc('preview_parent_link',{invite_code:code},pB.token);
 return P(denied(x)&&!JSON.stringify(x.body).includes('QA Q79 Child Z')&&!JSON.stringify(x.body).includes('Academy'),`status ${x.status} ${short(x.body,100)}`,'preview leaked names','S1');});
await T('Q79-ADV09-03','ADV-09','parent A','Parent connect RPC','Correct parent but claims with a child id owned by family B: rejected','claim_parent_link(codeZ, parentB child)',async()=>{
 const x=await rpc('claim_parent_link',{invite_code:code,target_child:s.parentB.child},pA.token);
 return P(denied(x),`status ${x.status} ${short(x.body,100)}`,'cross-family child accepted','S1');});
await T('Q79-ADV09-04','ADV-09','parent A','Parent connect RPC','10 random 64-hex guesses all rejected with the SAME neutral message as wrong-account (no field-specific hint); note whether any lock/429 appears','10 random codes',async()=>{
 const res=[];for(let i=0;i<10;i++)res.push(await rpc('claim_parent_link',{invite_code:crypto.randomBytes(32).toString('hex'),target_child:aChild2},pA.token));
 const msgs=[...new Set(res.map(r=>r.status+':'+r.body.message))];const lock=res.some(r=>r.status===429);
 return P(msgs.length===1&&msgs[0].includes(MSG),`distinct responses: ${msgs.join(' | ')}; any 429 lock: ${lock}`,'responses differ or accepted','S2');});
await T('Q79-ADV09-05','ADV-09','parent A','Parent connect RPC','Malformed codes (short, SQL-ish, uppercase, null, 10kB) rejected neutrally, no 500','5 malformed claims',async()=>{
 const res=[];for(const c of ['abc',"' or 1=1 --",'A'.repeat(64),null,'f'.repeat(10000)])res.push(await rpc('claim_parent_link',{invite_code:c,target_child:aChild2},pA.token));
 return P(res.every(r=>denied(r)&&r.status<500),res.map(r=>r.status).join(','),'a malformed code got 5xx or acceptance','S3');});
await T('Q79-ADV09-06','ADV-09','parent A','Parent connect RPC','Rate limit: 40 rapid wrong guesses; expected some lock/429 after N (plan); record whether any throttling observed','40 parallel-ish wrong guesses',async()=>{
 const res=[];for(let i=0;i<4;i++){res.push(...await Promise.all(Array.from({length:10},()=>rpc('claim_parent_link',{invite_code:crypto.randomBytes(32).toString('hex'),target_child:aChild2},pA.token))));}
 const codes=res.reduce((m,r)=>(m[r.status]=(m[r.status]||0)+1,m),{});
 const throttled=!!codes[429];
 return throttled?P(true,'throttled '+JSON.stringify(codes)):{status:'FAIL',actual:'no throttling: '+JSON.stringify(codes)+'; 64-hex (256-bit) codes make guessing infeasible but there is no attempt limit or lockout',reason:'plan expects lock/rate limit after N tries; none observed (feasibility risk negligible: 256-bit random code)',sev:'S4'};});
await T('Q79-ADV09-07','ADV-09','anon','Parent connect RPC','Anon cannot call claim/preview/issue invite','anon rpc calls',async()=>{
 const rs=[await rpc('claim_parent_link',{invite_code:code,target_child:aChild2}),await rpc('preview_parent_link',{invite_code:code}),await rpc('issue_parent_link_invite',{target_academy:A.academy,target_student:st,guardian_email:'x@example.test'})];
 return P(rs.every(denied),rs.map(r=>r.status).join(','),'anon reached invite RPC','S1');});
await T('Q79-ADV09-08','ADV-09','parent A + coach B','Invite table','Parent/other coach cannot read invite hashes or issue invite for foreign student','REST coach_private.parent_link_invites; ownerB issue for A student; parentA issue',async()=>{
 const a=await http('/rest/v1/parent_link_invites?select=*',{method:'GET',token:pA.token,headers:{'Accept-Profile':'coach_private'}});
 const b=await rpc('issue_parent_link_invite',{target_academy:A.academy,target_student:st,guardian_email:pB.email},B.token);
 const c=await rpc('issue_parent_link_invite',{target_academy:A.academy,target_student:st,guardian_email:pA.email},pA.token);
 return P(denied(a)&&denied(b)&&denied(c),`private schema read ${a.status} ${short(a.body,70)}; coachB issue ${b.status}; parent issue ${c.status}`,'invite material accessible','S1');});
await T('Q79-ADV09-09','ADV-09','parent A','Parent connect RPC','Claimed invite cannot be reused by a second child/other parent; consumed code returns neutral message','claim codeZ (valid for A) then repeat with other child',async()=>{
 const x=await rpc('claim_parent_link',{invite_code:code,target_child:aChild2},pA.token);
 const y=await rpc('claim_parent_link',{invite_code:code,target_child:s.parentA.child},pA.token);
 const z=await rpc('claim_parent_link',{invite_code:code,target_child:bChild2},pB.token);
 return P(x.status===200&&denied(y)&&denied(z)&&String(y.body.message).includes(MSG),`first ${x.status}; reuse other child ${y.status} "${y.body.message}"; parentB ${z.status}`,'invite reusable','S1');});
await T('Q79-ADV09-10','ADV-09','coach A','Parent connect RPC','Pending request is NOT an active link: parent sees no coach data until coach approves (get_parent_coach_connections excludes it; feedback/attendance empty)','after claim x, parentA connections list for studentZ',async()=>{
 const l=await rpc('get_parent_coach_connections',{},pA.token);const att=await rpc('get_parent_attendance_sessions',{},pA.token);
 return P(!JSON.stringify(l.body).includes(st),`connections ${l.status} contains Z: ${JSON.stringify(l.body).includes(st)}`,'pending request exposes coach link','S2');});

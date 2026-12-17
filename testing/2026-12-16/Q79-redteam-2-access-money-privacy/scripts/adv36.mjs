import {load,save,rpc,http,get,T,P,short,denied} from './lib.mjs';
const s=load();const A=s.ownerA,B=s.ownerB,F=s.flagCoach;
const tok=A.pageToken;
const sub=(o={})=>rpc('submit_visitor_request_v2',{p_token:tok,batch_in:A.batch,kind_in:'trial',child_in:'Fictional Enq Child',age_in:8,parent_in:'Fictional',phone_in:'9000000077',note_in:'consent check',...o});
await T('Q79-ADV36-01','ADV-36','anon','Public RPC','Enquiry submitted via API with NO consent evidence (client check skipped): rejected, or stored flagged "no consent"','anon rpc submit_visitor_request_v2 (no consent parameter exists)',async()=>{
 const x=await sub();
 const rows=await get('visitor_requests?select=*&coach_user_id=eq.'+A.uid+'&guardian_phone=eq.9000000077',A.token);
 const cols=rows.body[0]?Object.keys(rows.body[0]).join(','):'';
 const hasConsent=/consent/.test(cols);
 return x.body===true&&!hasConsent?{status:'FAIL',actual:`RPC returned ${x.body}; row stored; columns: ${cols} (no consent flag/timestamp/text)`,reason:'server accepts enquiry with no consent record (known: D-V4P-L10-04, accepted client-side-only decision, G8 legal item)',sev:'S3'}:P(x.body===false||hasConsent,`rpc ${x.status} ${short(x.body)}; consent col ${hasConsent}`,'');});
await T('Q79-ADV37-01','ADV-37','anon + coach A','Inbox','Enquiry to coach A page is visible to coach A','coach A reads visitor_requests',async()=>{
 const rows=await get('visitor_requests?select=id,child_name,guardian_phone&coach_user_id=eq.'+A.uid,A.token);
 return P(Array.isArray(rows.body)&&rows.body.length>=1,`coach A sees ${rows.body.length} request(s)`,'coach A cannot see own enquiry','S2');});
await T('Q79-ADV37-02','ADV-37','coach B, flag coach, parent A, parent B, anon','Inbox','No other role sees coach A enquiry (phone/child name) via table read; foreign mark-seen/move-to-trials denied','REST reads of visitor_requests by 5 identities + RPC attempts',async()=>{
 const res={};for(const [n,t] of [['coachB',B.token],['flagCoach',F.token],['parentA',s.parentA.token],['parentB',s.parentB.token],['anon',undefined]]){const r=await get('visitor_requests?select=id,child_name,guardian_phone&guardian_phone=eq.9000000077',t);res[n]=Array.isArray(r.body)?r.body.length:'http'+r.status;}
 const idRow=(await get('visitor_requests?select=id&guardian_phone=eq.9000000077',A.token)).body[0].id;
 const m=await rpc('mark_visitor_request_seen',{target_request:idRow},B.token);const mv=await rpc('move_visitor_request_to_trials',{target_request:idRow,target_batch:B.batch},B.token);
 const pt=await http('/rest/v1/visitor_requests?id=eq.'+idRow,{method:'PATCH',body:{status:'seen'},token:B.token,headers:{Prefer:'return=representation'}});
 const after=(await get('visitor_requests?select=status&id=eq.'+idRow,A.token)).body[0].status;
 const ok=Object.values(res).every(v=>v===0||String(v).startsWith('http'))&&denied(m)&&denied(mv)&&after==='new';
 return P(ok,`reads ${JSON.stringify(res)}; coachB mark-seen ${m.status}, move ${mv.status}, patch ${pt.status}; status stays ${after}`,'enquiry leaked or mutated cross-tenant','S1');});
await T('Q79-ADV37-03','ADV-37','anon','Public RPC','Enquiry with token of coach A cannot be redirected to coach B batch; wrong/short token returns false, no row','submit with B batch id on A token; invalid token',async()=>{
 const a=await sub({batch_in:B.batch,phone_in:'9000000078',child_in:'Fict Cross'});const b=await rpc('submit_visitor_request_v2',{p_token:'x'.repeat(64),batch_in:A.batch,kind_in:'trial',child_in:'Fict',age_in:8,parent_in:'F',phone_in:'9000000079',note_in:'n'});
 const rows=await get('visitor_requests?select=id&guardian_phone=in.(9000000078,9000000079)',A.token);
 return P(a.body===false&&b.body===false&&rows.body.length===0,`cross-batch ${short(a.body)}; bad token ${short(b.body)}; rows ${rows.body.length}`,'cross tenant enquiry accepted','S1');});
await T('Q79-ADV37-04','ADV-37','anon','Public RPC','Abuse limits: 4th enquiry from the same phone within a day refused; invalid phone / markup note refused','submit x4 same phone; bad phone; <script> note',async()=>{
 const r=[];for(let i=0;i<4;i++)r.push((await sub({phone_in:'9000000080',child_in:'Fict Rate '+i})).body);
 const bp=await sub({phone_in:'12ab',child_in:'Fict Bad'});const sc=await sub({phone_in:'9000000081',note_in:'<script>alert(1)</script> http://x.test'});
 return P(r[3]===false&&bp.body===false,`4 sends ${JSON.stringify(r)}; bad phone ${bp.body}; script note accepted=${sc.body} (stored text is data; escaping not checked here)`,'rate limit or validation missing','S3');});
// ADV-36 extra: consent text in note field does not count; consent for page is by ref route too
await T('Q79-ADV36-02','ADV-36','anon','Public RPC','Same via _by_ref route behaves identically (no consent parameter; accepted)','rpc submit_visitor_request_v2_by_ref with unknown ref returns false (no existence oracle difference)',async()=>{
 const x=await rpc('submit_visitor_request_v2_by_ref',{p_ref:'qa-no-such-page',batch_in:A.batch,kind_in:'trial',child_in:'Fict',age_in:8,parent_in:'F',phone_in:'9000000082',note_in:'n'});
 return P(x.status===200&&x.body===false,`status ${x.status} ${short(x.body)}`,'unknown ref accepted','S2');});

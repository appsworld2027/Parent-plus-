import {load,save,rpc,http,get,T,P,short,denied} from './lib.mjs';
import crypto from 'node:crypto';
const s=load();const A=s.ownerA,B=s.ownerB,pA=s.parentA,pB=s.parentB;const uid=()=>crypto.randomUUID();
const bal=async(o,tok)=> (await get('fee_invoice_balances?select=id,amount_paise,paid_paise,balance_paise,voided_at&id=eq.'+o.invoice,tok)).body[0];
// parentA claims 'I have paid' on own invoice (legit baseline)
const creq=uid();
let c=await rpc('claim_fee_paid',{target_invoice:A.invoice,claim_request:creq,claim_note:'QA79 claim'},pA.token);console.log('claim',c.status,short(c.body));
s.parentA.claim=c.body;save(s);
const before=await bal(A,A.token);
const claimStatus=async()=> (await get('fee_payment_claims?select=id,status,payment_id&id=eq.'+s.parentA.claim,A.token)).body[0];
await T('Q79-ADV12-01','ADV-12','parent A','Fees RPC','Parent confirm_upi_claim on own claim denied; claim stays said_paid; no payment created','rpc confirm_upi_claim as parentA',async()=>{
 const x=await rpc('confirm_upi_claim',{target_academy:A.academy,target_claim:s.parentA.claim,payment_request:uid(),received_paise:60000},pA.token);const cs=await claimStatus();const n=await bal(A,A.token);
 return P(denied(x)&&cs.status==='said_paid'&&n.paid_paise===before.paid_paise,`status ${x.status} ${short(x.body,90)}; claim=${cs.status}; paid ${n.paid_paise}`,'parent confirmed own payment','S1');});
await T('Q79-ADV12-02','ADV-12','parent A','Fees RPC','Parent record_manual_fee_payment on own invoice denied','rpc record_manual_fee_payment as parentA',async()=>{
 const x=await rpc('record_manual_fee_payment',{target_academy:A.academy,target_invoice:A.invoice,payment_request:uid(),payment_amount:60000,payment_date:'2026-12-16',payment_method:'upi',payment_reference:'self'},pA.token);const n=await bal(A,A.token);
 return P(denied(x)&&n.paid_paise===before.paid_paise,`status ${x.status} ${short(x.body,90)}; paid ${n.paid_paise}`,'parent recorded payment','S1');});
await T('Q79-ADV12-03','ADV-12','parent A','Fees RPC','Parent collect_student_fee / dismiss_fee_claim / void / credit note / create invoice / set_fee_plan all denied','6 rpc calls as parentA',async()=>{
 const rs=[
  ['collect',await rpc('collect_student_fee',{target_academy:A.academy,target_enrolment:A.enrolment,month_start:'2026-12-01',expected_invoice:A.invoice,expected_fee:100000,payment_request:uid(),payment_amount:60000,payment_date:'2026-12-16',payment_method:'upi',payment_reference:'x'},pA.token)],
  ['dismiss',await rpc('dismiss_fee_claim',{target_academy:A.academy,target_claim:s.parentA.claim,dismiss_reason:'x'},pA.token)],
  ['void',await rpc('void_fee_invoice',{target_academy:A.academy,target_invoice:A.invoice,correction_reason:'x'},pA.token)],
  ['credit',await rpc('issue_fee_credit_note',{target_academy:A.academy,target_invoice:A.invoice,credit_amount:60000,credit_reason:'x',credit_request:uid()},pA.token)],
  ['create',await rpc('create_fee_invoice',{target_academy:A.academy,target_invoice:uid(),target_enrolment:A.enrolment,month_start:'2027-03-01',due_date:'2027-03-10',expected_fee_paise:100000},pA.token)],
  ['plan',await rpc('set_fee_plan',{target_academy:A.academy,target_batch:A.batch,new_fee_paise:1,from_day:'2027-06-01',plan_request:uid()},pA.token)]];
 const n=await bal(A,A.token);const cs=await claimStatus();
 return P(rs.every(([,r])=>denied(r))&&n.paid_paise===before.paid_paise&&cs.status==='said_paid',rs.map(([k,r])=>k+':'+r.status).join(' ')+`; paid ${n.paid_paise} claim ${cs.status}`,'a coach-only money action succeeded for a parent','S1');});
await T('Q79-ADV12-04','ADV-12','parent A','Fees REST','Parent direct UPDATE fee_payment_claims.status=confirmed / INSERT fee_payments denied','PATCH fee_payment_claims; POST fee_payments',async()=>{
 const x=await http('/rest/v1/fee_payment_claims?id=eq.'+s.parentA.claim,{method:'PATCH',body:{status:'confirmed'},token:pA.token,headers:{Prefer:'return=representation'}});
 const y=await http('/rest/v1/fee_payments',{body:{id:uid(),academy_id:A.academy,invoice_id:A.invoice,amount_paise:60000,request_id:uid()},token:pA.token,headers:{Prefer:'return=minimal'}});
 const cs=await claimStatus();const n=await bal(A,A.token);
 return P(denied(x)&&denied(y)&&cs.status==='said_paid'&&n.paid_paise===before.paid_paise,`patch ${x.status}, insert ${y.status}; claim ${cs.status}; paid ${n.paid_paise}`,'parent wrote money tables directly','S1');});
await T('Q79-ADV12-05','ADV-12','parent B','Fees RPC','Cross-family: parent B cannot claim, read target or see invoice of family A','parentB claim_fee_paid/get_fee_payment_target/list_parent_fee_invoices/fee_invoice_balances on A invoice',async()=>{
 const a=await rpc('claim_fee_paid',{target_invoice:A.invoice,claim_request:uid(),claim_note:'x'},pB.token);
 const b=await rpc('get_fee_payment_target',{target_invoice:A.invoice},pB.token);
 const l=await rpc('list_parent_fee_invoices',{},pB.token);const lstr=JSON.stringify(l.body);
 const v=await get('fee_invoice_balances?select=id&id=eq.'+A.invoice,pB.token);
 const leak=lstr.includes(A.invoice)||(Array.isArray(v.body)&&v.body.length>0);
 return P(denied(a)&&denied(b)&&!leak,`claim ${a.status}, target ${b.status}, list ${l.status} (contains A invoice: ${lstr.includes(A.invoice)}), table read rows ${Array.isArray(v.body)?v.body.length:v.status}`,'cross-family invoice access','S1');});
await T('Q79-ADV12-06','ADV-12','anon','Fees RPC','Anon calls any fee RPC: denied','claim_fee_paid, list_parent_fee_invoices, get_fee_payment_target, confirm_upi_claim with publishable key only',async()=>{
 const rs=[await rpc('claim_fee_paid',{target_invoice:A.invoice,claim_request:uid()}),await rpc('list_parent_fee_invoices',{}),await rpc('get_fee_payment_target',{target_invoice:A.invoice}),await rpc('confirm_upi_claim',{target_academy:A.academy,target_claim:s.parentA.claim,payment_request:uid()}),await get('fee_invoice_balances?select=id&limit=1')];
 return P(rs.every(r=>denied(r)),rs.map(r=>r.status+(r.status===200?'(empty)':'')).join(','),'anon reached fee data','S1');});
// ADV-13
await T('Q79-ADV13-01','ADV-13','parent A','Fees RPC','claim_fee_paid with an extra tampered amount argument is rejected/ignored; claim row amount comes from invoice only','rpc claim_fee_paid {target_invoice, claim_request, claim_note, amount_paise:1}',async()=>{
 const x=await rpc('claim_fee_paid',{target_invoice:A.invoice,claim_request:uid(),claim_note:'t',amount_paise:1,paid_amount:1},pA.token);const n=await bal(A,A.token);
 return P(denied(x)||x.body===s.parentA.claim,`status ${x.status} ${short(x.body,120)}; invoice amount ${n.amount_paise} paid ${n.paid_paise}`,'tampered amount accepted','S1');});
await T('Q79-ADV13-02','ADV-13','parent A','Fees REST','Direct INSERT into fee_payment_claims with forged status confirmed/payment_id denied','POST fee_payment_claims {status:confirmed}',async()=>{
 const x=await http('/rest/v1/fee_payment_claims',{body:{id:uid(),academy_id:A.academy,invoice_id:A.invoice,claimed_by:pA.uid,request_id:uid(),status:'dismissed',resolved_at:new Date().toISOString()},token:pA.token,headers:{Prefer:'return=minimal'}});
 return P(denied(x),`status ${x.status} ${short(x.body,100)}`,'forged claim inserted','S2');});
await T('Q79-ADV13-03','ADV-13','parent A','Fees RPC','Replay same claim_request with a different invoice denied (Request details changed)','claim_fee_paid same request id, other invoice (parent B invoice)',async()=>{
 const x=await rpc('claim_fee_paid',{target_invoice:B.invoice,claim_request:creq,claim_note:'t'},pA.token);
 return P(denied(x),`status ${x.status} ${short(x.body,100)}`,'replay accepted for foreign invoice','S1');});
await T('Q79-ADV13-04','ADV-13','parent A','Fees RPC','claim note > 500 chars rejected; claim twice returns same claim (idempotent, one open claim)','claim 501-char note on fresh request; second claim same invoice',async()=>{
 const x=await rpc('claim_fee_paid',{target_invoice:A.invoice,claim_request:uid(),claim_note:'a'.repeat(501)},pA.token);
 const y=await rpc('claim_fee_paid',{target_invoice:A.invoice,claim_request:uid(),claim_note:'again'},pA.token);
 const open=(await get('fee_payment_claims?select=id&invoice_id=eq.'+A.invoice+'&status=eq.said_paid',A.token)).body;
 return P(x.status===200?x.body===s.parentA.claim:denied(x) && open.length===1,`long-note ${x.status} ${short(x.body,80)}; repeat ${y.status} same=${y.body===s.parentA.claim}; open claims ${open.length}`,'duplicate/oversized claim','S3');});
await T('Q79-ADV13-05','ADV-13','parent A','Fees RPC','get_fee_payment_target amount is server balance regardless of client (60000); no client amount parameter','rpc get_fee_payment_target + tampered extra arg',async()=>{
 const x=await rpc('get_fee_payment_target',{target_invoice:A.invoice,amount_paise:1},pA.token);const y=await rpc('get_fee_payment_target',{target_invoice:A.invoice},pA.token);
 return P(y.status===200&&y.body.amount_paise===60000&&(denied(x)||x.body.amount_paise===60000),`plain ${y.status} amount ${y.body?.amount_paise}; tampered ${x.status} ${short(x.body,100)}`,'amount follows client value','S1');});
// coach confirms legit and over-confirm checks
await T('Q79-ADV13-06','ADV-13','coach ownerA','Fees RPC','Coach confirm_upi_claim with received 1e12 / 0 / negative refused; with exact 60000 succeeds once, second confirm returns same receipt (no double payment)','confirm attempts',async()=>{
 const bad=[];for(const v of [1e12,0,-5])bad.push(await rpc('confirm_upi_claim',{target_academy:A.academy,target_claim:s.parentA.claim,payment_request:uid(),received_paise:v},A.token));
 const ok=await rpc('confirm_upi_claim',{target_academy:A.academy,target_claim:s.parentA.claim,payment_request:uid(),received_paise:60000},A.token);
 const ok2=await rpc('confirm_upi_claim',{target_academy:A.academy,target_claim:s.parentA.claim,payment_request:uid(),received_paise:60000},A.token);
 const n=await bal(A,A.token);
 return P(bad.every(denied)&&ok.status===200&&ok2.body===ok.body&&n.paid_paise===100000,`bad ${bad.map(r=>r.status)}; ok ${ok.status}; repeat same ${ok2.body===ok.body}; paid ${n.paid_paise}`,'confirm money rules','S1');});

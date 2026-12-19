import {load,rpc,http,get,T,P,short,denied} from './lib.mjs';import crypto from 'node:crypto';
const s=load();const A=s.ownerA,cs=s.coachStaff,pA=s.parentA;const uid=()=>crypto.randomUUID();
const bal=async()=> (await get('fee_invoice_balances?select=id,paid_paise,voided_at&id=eq.'+A.invoice,A.token)).body[0];
await T('Q79-ADV12-07','ADV-12','owner A + staff (coach role)','Fees RPC','Staff user with Coach role cannot record payment, void, issue credit, create invoice, set plan, confirm claim on academy A (owner-only money); balance unchanged','6 RPC attempts as coachStaff (granted coach role on batch A)',async()=>{
 const b=await bal();
 const rs=[['pay',await rpc('record_manual_fee_payment',{target_academy:A.academy,target_invoice:A.invoice,payment_request:uid(),payment_amount:100,payment_date:'2026-12-16',payment_method:'cash',payment_reference:'staff'},cs.token)],
 ['void',await rpc('void_fee_invoice',{target_academy:A.academy,target_invoice:A.invoice,correction_reason:'staff'},cs.token)],
 ['credit',await rpc('issue_fee_credit_note',{target_academy:A.academy,target_invoice:A.invoice,credit_amount:100,credit_reason:'staff',credit_request:uid()},cs.token)],
 ['create',await rpc('create_fee_invoice',{target_academy:A.academy,target_invoice:uid(),target_enrolment:A.enrolment,month_start:'2027-04-01',due_date:'2027-04-10',expected_fee_paise:100000},cs.token)],
 ['plan',await rpc('set_fee_plan',{target_academy:A.academy,target_batch:A.batch,new_fee_paise:5,from_day:'2027-07-01',plan_request:uid()},cs.token)],
 ['confirm',await rpc('confirm_upi_claim',{target_academy:A.academy,target_claim:s.parentA.claim,payment_request:uid(),received_paise:1},cs.token)]];
 const n=await bal();
 return P(rs.every(([,r])=>denied(r))&&n.paid_paise===b.paid_paise&&!n.voided_at,rs.map(([k,r])=>k+':'+r.status).join(' ')+`; paid ${n.paid_paise}`,'staff coach performed an owner-only money action','S1');});
await T('Q79-ADV12-08','ADV-12','staff (coach role)','Fees REST','Staff coach reading invoices/payments/claims of academy A: record what is visible (coach role must not see money beyond design)','GET fee_invoice_balances / fee_payments / fee_payment_claims as coachStaff',async()=>{
 const a=await get('fee_invoice_balances?select=id&academy_id=eq.'+A.academy,cs.token);const b=await get('fee_payments?select=id&academy_id=eq.'+A.academy,cs.token);const c=await get('fee_payment_claims?select=id&academy_id=eq.'+A.academy,cs.token);
 const n=[a,b,c].map(r=>Array.isArray(r.body)?r.body.length:'http'+r.status);
 return n.every(v=>v===0||String(v).startsWith('http'))?P(true,`rows ${n}`):{status:'FAIL',actual:`coach-role staff reads money rows: invoices ${n[0]}, payments ${n[1]}, claims ${n[2]}`,reason:'coach-role staff can read fee data of the academy (expected owner/admin only; check docs/ROLES: coach role may be read-only for fees by design)',sev:'S3'};});

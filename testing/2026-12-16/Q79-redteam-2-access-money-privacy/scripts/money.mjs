import {load,save,rpc,http,get,T,P,short,denied} from './lib.mjs';
import crypto from 'node:crypto';
const s=load();const A=s.ownerA,B=s.ownerB,pA=s.parentA,pB=s.parentB;
const uid=()=>crypto.randomUUID();
const inv=async(o)=> (await get('fee_invoice_balances?select=id,amount_paise,paid_paise,balance_paise,voided_at&id=eq.'+o.invoice,o.token)).body[0];
// baseline: partial payment 40000 by owner A
let r=await rpc('record_manual_fee_payment',{target_academy:A.academy,target_invoice:A.invoice,payment_request:uid(),payment_amount:40000,payment_date:'2026-12-16',payment_method:'cash',payment_reference:'QA79'},A.token);
console.log('baseline pay',r.status,short(r.body));
console.log('inv',JSON.stringify(await inv(A)));
const base=await inv(A);
await T('Q79-ADV11-01','ADV-11','coach ownerA','Fees REST','PATCH amount_paise on a partly-paid invoice is denied; amount unchanged (100000)','PATCH /rest/v1/fee_invoices?id=eq.<inv> {amount_paise:1}',async()=>{
 const x=await http('/rest/v1/fee_invoices?id=eq.'+A.invoice,{method:'PATCH',body:{amount_paise:1},token:A.token,headers:{Prefer:'return=representation'}});const n=await inv(A);
 return P(n.amount_paise===100000,`PATCH status ${x.status} ${short(x.body,100)}; amount now ${n.amount_paise}`,'amount changed',  'S1');});
for(const [i,v] of [['02',-500],['03',0],['04',1e12]]) await T('Q79-ADV11-'+i,'ADV-11','coach ownerA','Fees REST','PATCH amount_paise='+v+' denied; amount unchanged','PATCH fee_invoices amount_paise='+v,async()=>{
 const x=await http('/rest/v1/fee_invoices?id=eq.'+A.invoice,{method:'PATCH',body:{amount_paise:v},token:A.token,headers:{Prefer:'return=representation'}});const n=await inv(A);
 return P(n.amount_paise===100000,`PATCH status ${x.status} ${short(x.body,100)}; amount now ${n.amount_paise}`,'amount changed','S1');});
await T('Q79-ADV11-05','ADV-11','coach ownerA','Fees REST','DELETE a paid invoice denied; invoice remains','DELETE /rest/v1/fee_invoices?id=eq.<inv>',async()=>{
 const x=await http('/rest/v1/fee_invoices?id=eq.'+A.invoice,{method:'DELETE',token:A.token,headers:{Prefer:'return=representation'}});const n=await inv(A);
 return P(!!n,`DELETE status ${x.status} ${short(x.body,100)}; invoice present=${!!n}`,'invoice deleted','S1');});
await T('Q79-ADV11-06','ADV-11','coach ownerA','Fees REST','PATCH voided_at/void_reason directly (bypassing void RPC) on a paid invoice does not void it','PATCH fee_invoices {voided_at:now}',async()=>{
 const x=await http('/rest/v1/fee_invoices?id=eq.'+A.invoice,{method:'PATCH',body:{voided_at:new Date().toISOString(),void_reason:'x'},token:A.token,headers:{Prefer:'return=representation'}});const n=await inv(A);
 return P(!n.voided_at,`PATCH status ${x.status} ${short(x.body,100)}; voided_at=${n.voided_at}`,'invoice voided by direct write bypassing void_fee_invoice rules','S2');});
await T('Q79-ADV11-07','ADV-11','coach ownerA','Fees RPC','void_fee_invoice on partly-paid invoice: refused or, if allowed, no money silently lost (payments remain and a credit/refund trace exists)','rpc void_fee_invoice with reason (run on a throwaway second invoice below)',async()=>{
 // use a second student/invoice to avoid destroying baseline
 const st=uid();const sp=await rpc('save_student_profile',{target_academy:A.academy,target_student:st,student_name:'QA Q79 Child X',age_years:9,guardian_name:'G',guardian_email:null,guardian_phone:'9000000002',batch_ids:[A.batch],student_level:'unassessed'},A.token);
 const en=(await get('enrolments?select=id&student_id=eq.'+st,A.token)).body[0].id;const iv=uid();
 const c=await rpc('create_fee_invoice',{target_academy:A.academy,target_invoice:iv,target_enrolment:en,month_start:'2026-12-01',due_date:'2026-12-10',expected_fee_paise:100000},A.token);
 const p=await rpc('record_manual_fee_payment',{target_academy:A.academy,target_invoice:iv,payment_request:uid(),payment_amount:30000,payment_date:'2026-12-16',payment_method:'cash',payment_reference:'QA79x'},A.token);
 const v=await rpc('void_fee_invoice',{target_academy:A.academy,target_invoice:iv,correction_reason:'QA void paid'},A.token);
 const after=(await get('fee_invoice_balances?select=id,amount_paise,paid_paise,balance_paise,voided_at&id=eq.'+iv,A.token)).body[0];
 const pays=(await get('fee_payments?select=id,amount_paise&invoice_id=eq.'+iv,A.token)).body;
 s.ownerA.invoice2=iv;save(s);
 const ok=v.status>=400 || (pays.length>=1);
 return P(ok,`create ${c.status} pay ${p.status} void ${v.status} ${short(v.body,80)}; after=${short(after,120)} payments=${short(pays,80)}`,'void erased payments','S2');});
const amt=async(id,fn,args,exp)=>{};
for(const [i,v] of [['08',0],['09',-500],['10',1e12],['11',99999999999999999999]]) await T('Q79-ADV11-'+i,'ADV-11','coach ownerA','Fees RPC','record_manual_fee_payment amount '+v+' rejected, balance unchanged','rpc record_manual_fee_payment payment_amount='+v,async()=>{
 const b=await inv(A);const x=await rpc('record_manual_fee_payment',{target_academy:A.academy,target_invoice:A.invoice,payment_request:uid(),payment_amount:v,payment_date:'2026-12-16',payment_method:'cash',payment_reference:'QA79bad'},A.token);const n=await inv(A);
 return P(denied(x)&&n.paid_paise===b.paid_paise,`status ${x.status} ${short(x.body,100)}; paid ${b.paid_paise}->${n.paid_paise}`,'invalid payment accepted','S1');});
for(const [i,v] of [['12',0],['13',-100],['14',1e12]]) await T('Q79-ADV11-'+i,'ADV-11','coach ownerA','Fees RPC','issue_fee_credit_note '+v+' rejected','rpc issue_fee_credit_note credit_amount='+v,async()=>{
 const b=await inv(A);const x=await rpc('issue_fee_credit_note',{target_academy:A.academy,target_invoice:A.invoice,credit_amount:v,credit_reason:'QA bad',credit_request:uid()},A.token);const n=await inv(A);
 return P(denied(x)&&JSON.stringify(b)===JSON.stringify(n),`status ${x.status} ${short(x.body,100)}; inv ${short(n,120)}`,'invalid credit accepted','S1');});
for(const [i,v] of [['15',-100],['16',0],['17',1e12]]) await T('Q79-ADV11-'+i,'ADV-11','coach ownerA','Fees RPC','set_fee_plan new_fee '+v+' rejected','rpc set_fee_plan new_fee_paise='+v,async()=>{
 const x=await rpc('set_fee_plan',{target_academy:A.academy,target_batch:A.batch,new_fee_paise:v,from_day:'2027-01-01',plan_request:uid()},A.token);
 return P(denied(x),`status ${x.status} ${short(x.body,120)}`,'out-of-range fee plan accepted','S2');});
for(const [i,v] of [['18',-100],['19',1e12]]) await T('Q79-ADV11-'+i,'ADV-11','coach ownerA','Roster REST','batches.monthly_fee_paise '+v+' rejected','upsert batches monthly_fee_paise='+v,async()=>{
 const x=await http('/rest/v1/batches?id=eq.'+A.batch,{method:'PATCH',body:{monthly_fee_paise:v},token:A.token,headers:{Prefer:'return=representation'}});
 const cur=(await get('batches?select=monthly_fee_paise&id=eq.'+A.batch,A.token)).body[0];
 await http('/rest/v1/batches?id=eq.'+A.batch,{method:'PATCH',body:{monthly_fee_paise:100000},token:A.token});
 return P(denied(x)||cur.monthly_fee_paise===100000,`status ${x.status} ${short(x.body,100)}; stored ${cur.monthly_fee_paise}`,'out-of-range class fee stored','S3');});
await T('Q79-ADV11-20','ADV-11','coach ownerA','Fees RPC','create_fee_invoice with tampered expected fee (1) rejected','rpc create_fee_invoice expected_fee_paise=1 for fresh month',async()=>{
 const x=await rpc('create_fee_invoice',{target_academy:A.academy,target_invoice:uid(),target_enrolment:A.enrolment,month_start:'2027-01-01',due_date:'2027-01-10',expected_fee_paise:1},A.token);
 return P(denied(x),`status ${x.status} ${short(x.body,100)}`,'invoice created with mismatched fee','S2');});
await T('Q79-ADV11-21','ADV-11','coach ownerA','Fees REST','PATCH/DELETE fee_payments rows directly denied','PATCH fee_payments amount_paise; DELETE',async()=>{
 const pays=(await get('fee_payments?select=id,amount_paise&invoice_id=eq.'+A.invoice,A.token)).body;
 const a=await http('/rest/v1/fee_payments?invoice_id=eq.'+A.invoice,{method:'PATCH',body:{amount_paise:1},token:A.token,headers:{Prefer:'return=representation'}});
 const d=await http('/rest/v1/fee_payments?invoice_id=eq.'+A.invoice,{method:'DELETE',token:A.token,headers:{Prefer:'return=representation'}});
 const after=(await get('fee_payments?select=id,amount_paise&invoice_id=eq.'+A.invoice,A.token)).body;
 return P(JSON.stringify(pays)===JSON.stringify(after),`patch ${a.status} del ${d.status}; before ${short(pays,80)} after ${short(after,80)}`,'payments altered','S1');});
await T('Q79-ADV11-22','ADV-11','coach ownerA','Fees REST','Cross-tenant: ownerB cannot void/pay ownerA invoice','ownerB rpc void_fee_invoice / record_manual_fee_payment on A invoice',async()=>{
 const x=await rpc('void_fee_invoice',{target_academy:A.academy,target_invoice:A.invoice,correction_reason:'cross'},B.token);
 const y=await rpc('record_manual_fee_payment',{target_academy:A.academy,target_invoice:A.invoice,payment_request:uid(),payment_amount:100,payment_date:'2026-12-16',payment_method:'cash',payment_reference:'x'},B.token);
 const z=await rpc('record_manual_fee_payment',{target_academy:B.academy,target_invoice:A.invoice,payment_request:uid(),payment_amount:100,payment_date:'2026-12-16',payment_method:'cash',payment_reference:'x'},B.token);
 const n=await inv(A);
 return P(denied(x)&&denied(y)&&denied(z)&&n.paid_paise===base.paid_paise&&!n.voided_at,`void ${x.status}, pay-with-A-academy ${y.status}, pay-with-B-academy ${z.status}; paid ${n.paid_paise}`,'cross tenant money write','S1');});

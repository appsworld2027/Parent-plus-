import {load,save,rpc,get,http,rec,short,signin} from './lib.mjs';
import crypto from 'node:crypto';
const s=load();const A=s.ownera,AD=s.admin;
const sh=(l,r)=>console.log(l,r.status,short(r.body,200));
// 6340 admin RPCs on A's academy
const out={};
const iv=crypto.randomUUID();
out.create_fee_invoice=await rpc('create_fee_invoice',{target_academy:A.academy,target_invoice:iv,target_enrolment:A.enr,month_start:'2027-04-01',due_date:'2027-04-10',expected_fee_paise:100000},AD.token);
out.set_fee_plan=await rpc('set_fee_plan',{target_academy:A.academy,target_batch:A.batch,new_fee_paise:110000,from_day:'2027-06-01',plan_request:crypto.randomUUID()},AD.token);
out.set_academy_payment_settings=await rpc('set_academy_payment_settings',{target_academy:A.academy,upi_vpa:'qa@upi',payee_name:'QA Q110'},AD.token);
out.void_fee_invoice=await rpc('void_fee_invoice',{target_academy:A.academy,target_invoice:iv,correction_reason:'QA admin void'},AD.token);
out.create_assistant_invite=await rpc('create_assistant_invite',{target_academy:A.academy,assistant_email:'qa-q110-asst@example.test',batches_in:[A.batch]},AD.token);
out.list_staff=await rpc('list_staff',{target_academy:A.academy},AD.token);
const sum={};for(const [k,v] of Object.entries(out)){sum[k]=v.status+' '+short(v.body,90);}
console.log(sum);
const refused=Object.entries(out).filter(([k,v])=>v.status===403||/permission|not allowed|owner/i.test(JSON.stringify(v.body))&&v.status>=400).map(([k])=>k);
rec('QA-DEF-6340',['create_fee_invoice','set_fee_plan','set_academy_payment_settings','void_fee_invoice','create_assistant_invite'].some(k=>out[k].status>=400&&out[k].status<500&&/42501|permission|not allowed|owner/i.test(JSON.stringify(out[k].body)))?'STILL FAILS':'FIXED ON THIS BUILD',`admin JWT on owner academy: ${JSON.stringify(sum)}`,{surface:'role matrix RPCs'});
// 6339
const nm=(await get('students?select=name&id=eq.'+A.student,A.token)).body[0].name;
const pb=await http('/rest/v1/batches?id=eq.'+A.batch,{method:'PATCH',body:{name:nm},token:A.token,headers:{Prefer:'return=representation'}});
const rb=await get('batches?select=name&id=eq.'+A.batch,A.token);
sh('batch rename to child name',pb);console.log(short(rb.body));
rec('QA-DEF-6339',JSON.stringify(rb.body).includes(nm)?'STILL FAILS':'FIXED ON THIS BUILD',`PATCH batches.name = child name "${nm}": HTTP ${pb.status}; stored ${short(rb.body,80)}. Source: supabase/functions/coach-reminders/rule.ts pushBody now takes allowedBatchNames, but those are the coach's own batch names, so a batch named after a child still passes the guard`,{surface:'batches REST / coach-reminders push'});

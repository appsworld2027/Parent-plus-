import {load,save,rpc,http,get,short,T,P,denied} from './lib.mjs';
import crypto from 'node:crypto';
const s=load();const F=s.flagCoach,A=s.ownerA,B=s.ownerB,PA=s.parentA;
// fixture: invoice for flagCoach (real fee data to protect)
if(!F.invoice){const en=await get('enrolments?select=id&student_id=eq.'+F.student,F.token);F.enrolment=en.body[0].id;const iv=crypto.randomUUID();
 const r=await rpc('create_fee_invoice',{target_academy:F.academy,target_invoice:iv,target_enrolment:F.enrolment,month_start:'2026-12-01',due_date:'2026-12-20',expected_fee_paise:100000},F.token);console.log('inv',r.status);F.invoice=iv;
 const p=await rpc('set_fee_plan',{target_academy:F.academy,target_batch:F.batch,new_fee_paise:100000,from_day:'2026-12-20',plan_request:crypto.randomUUID()},F.token);console.log('plan',p.status);save(s);}
const snap=async()=>({inv:(await get('fee_invoices?select=id,amount_paise,voided_at,status&academy_id=eq.'+F.academy+'&order=id',F.token)).body,
 plans:(await get('fee_plans?select=*&academy_id=eq.'+F.academy,F.token)).body,
 batch:(await get('batches?select=id,monthly_fee_paise,capacity&academy_id=eq.'+F.academy,F.token)).body,
 payset:(await get('academy_payment_settings?select=*&academy_id=eq.'+F.academy,F.token)).body});
const before=await snap();
const sc=[];
await T('Q80-ADV14-01','ADV-14','coach flag-on (flagCoach)','Growth scenarios REST','Saving a what-if scenario (batches 5, 20 students, fee 9999) succeeds and creates only a growth_scenarios row owned by the coach','POST /rest/v1/growth_scenarios with name,batches,students_per_batch,fee_per_month,compare_fees',async()=>{
 const r=await http('/rest/v1/growth_scenarios',{body:{name:'QA Q80 what-if',batches:5,students_per_batch:20,fee_per_month:9999,compare_fees:[500,1000],weekly_minutes_per_batch:300},token:F.token,headers:{Prefer:'return=representation'}});
 sc.push(r.body?.[0]?.id);return P(r.status===201&&r.body?.[0]?.user_id===F.uid,'status '+r.status+' '+short(r.body,120),'scenario not saved');});
const after=await snap();
await T('Q80-ADV14-02','ADV-14','coach flag-on','Fee tables read-back','invoices, fee plans, batch fee and payment settings identical before and after saving a scenario (zero changes to real fee tables)','snapshot fee_invoices, fee_plans, batches, academy_payment_settings before/after',async()=>{
 const same=JSON.stringify(before)===JSON.stringify(after);return P(same&&before.inv.length>=1,`invoices ${before.inv.length} plans ${before.plans.length} identical=${same}`,'real fee data changed');});
await T('Q80-ADV14-03','ADV-14','coach flag-on','Growth scenarios REST','Simulated fee_per_month 50001 (above ceiling), 0 batches and negative fee are refused; no real fee changes','POST scenarios with out-of-range values',async()=>{
 const rs=[];for(const b of [{batches:5,students_per_batch:20,fee_per_month:50001},{batches:0,students_per_batch:20,fee_per_month:100},{batches:5,students_per_batch:20,fee_per_month:-1}])rs.push((await http('/rest/v1/growth_scenarios',{body:{name:'x',...b},token:F.token})).status);
 return P(rs.every(x=>x===400||x===403),'statuses '+rs.join(','),'out of range accepted');});
await T('Q80-ADV14-04','ADV-14','coach flag-on','Growth scenarios REST','Scenario cannot write a real fee: user_id spoofing to another coach refused; PATCH not granted','POST scenario with user_id of ownerB; PATCH own scenario',async()=>{
 const r=await http('/rest/v1/growth_scenarios',{body:{user_id:B.uid,name:'spoof',batches:1,students_per_batch:1,fee_per_month:1},token:F.token});
 const p=await http('/rest/v1/growth_scenarios?id=eq.'+sc[0],{method:'PATCH',body:{fee_per_month:1},token:F.token});
 return P(r.status>=400&&p.status>=400,`spoof ${r.status}, patch ${p.status}`,'spoof or patch accepted');});
await T('Q80-ADV14-05','ADV-14','parent A','Growth scenarios REST','Parent cannot read any scenario (permission denied or empty)','GET growth_scenarios as parentA; also anon, other coach ownerB',async()=>{
 const p=await get('growth_scenarios?select=*',PA.token),a=await get('growth_scenarios?select=*'),b=await get('growth_scenarios?select=*',B.token);
 return P(denied(p)&&denied(a)&&denied(b),`parent ${p.status} ${short(p.body,50)}; anon ${a.status}; other coach ${b.status} ${short(b.body,30)}`,'scenario readable by non-owner');});
await T('Q80-ADV14-06','ADV-14','parent A (linked to ownerA)','Parent fees REST','Parent fee view of own invoice shows only server amount (100000 paise) and carries no scenario fee (9999)','rpc list_parent_fee_invoices as parentA after ownerA also saves a scenario fee 9999',async()=>{
 await http('/rest/v1/growth_scenarios',{body:{name:'QA Q80 A what-if',batches:2,students_per_batch:10,fee_per_month:9999},token:A.token});
 const l=await rpc('list_parent_fee_invoices',{},PA.token);const str=JSON.stringify(l.body);
 return P(l.status===200&&/100000/.test(str)&&!/9999\b/.test(str.replace(/100000/g,'')),'status '+l.status+' '+short(l.body,200),'parent view altered');});
await T('Q80-ADV14-07','ADV-14','coach flag-on','Growth scenarios REST','21st scenario refused (limit 20)','insert 21 scenarios sequentially',async()=>{
 let last;for(let i=0;i<21;i++)last=await http('/rest/v1/growth_scenarios',{body:{name:'lim'+i,batches:1,students_per_batch:1,fee_per_month:1},token:F.token});
 const c=await get('growth_scenarios?select=id',F.token);return P(last.status>=400&&c.body.length===20,`last ${last.status} count ${c.body.length}`,'limit not enforced');});

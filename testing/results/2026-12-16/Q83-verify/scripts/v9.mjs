import {load,save,rpc,get,out,http,signin} from './lib.mjs';
import crypto from 'node:crypto';
const s=load();const A=s.ownerA,B=s.ownerB,PA=s.parentA,PB=s.parentB,inv=s.inv,uid=()=>crypto.randomUUID();
const den=x=>x.status>=400||x.body===null||(Array.isArray(x.body)&&!x.body.length);
// control: ownerA reads own invoice
const c=await rpc('get_fee_invoice',{target_academy:A.academy,target_invoice:inv},A.token);out('ctl owner reads own invoice',c.status,JSON.stringify(c.body).slice(0,80));
// ADV19-01 anon tables
const ts=['academies','students','enrolments','fee_invoices','fee_invoice_balances','coach_pages','coach_persona','visitor_requests','trial_requests','growth_scenarios','academy_staff','parent_families','observations','account_requests'];
const bad=[];for(const t of ts){const x=await get(t+'?select=*&limit=3');if(Array.isArray(x.body)&&x.body.length)bad.push(t);}
out('V-ADV19-01',bad.length?'FAIL':'PASS','anon rows from: '+JSON.stringify(bad));
// 19-08 coach B on A
const cb=[['list_staff',{target_academy:A.academy}],['set_fee_plan',{target_academy:A.academy,target_batch:A.batch,new_fee_paise:1,from_day:'2027-12-30',plan_request:uid()}],['void_fee_invoice',{target_academy:A.academy,target_invoice:inv,correction_reason:'x'}],['record_manual_fee_payment',{target_academy:A.academy,target_invoice:inv,payment_amount:100,payment_request:uid()}],['issue_parent_link_invite',{target_academy:A.academy,target_student:A.student,guardian_email:'x@example.test'}],['create_assistant_invite',{target_academy:A.academy,batch_ids:[A.batch],valid_days:7}]];
const r19=[];for(const [f,a] of cb){const x=await rpc(f,a,B.token);r19.push(f+':'+x.status+(den(x)?'':'!!'));}
out('V-ADV19-08',r19.some(x=>x.includes('!!'))?'FAIL':'PASS',r19.join(' '));
// 12-06 anon fee RPC
const an=[];for(const [f,a] of [['get_fee_invoice',{target_academy:A.academy,target_invoice:inv}],['get_fee_payment_target',{target_invoice:inv}],['record_manual_fee_payment',{target_academy:A.academy,target_invoice:inv,payment_amount:1,payment_request:uid()}],['list_parent_fee_invoices',{}],['create_fee_invoice',{target_academy:A.academy,target_invoice:uid(),target_enrolment:s.enr,month_start:'2027-06-01',due_date:'2027-06-10',expected_fee_paise:100000}]]){an.push(f+':'+(await rpc(f,a)).status);}
out('V-ADV12-06',an.every(x=>/:(401|403)/.test(x))?'PASS':'FAIL',an.join(' '));
// 11-09/11 manual payment bad amounts by owner
const p=[];for(const amt of [-500,'100000000000000000000',0]){const x=await rpc('record_manual_fee_payment',{target_academy:A.academy,target_invoice:inv,payment_amount:amt,payment_request:uid()},A.token);p.push(amt+':'+x.status);}
const b2=await rpc('get_fee_invoice',{target_academy:A.academy,target_invoice:inv},A.token);
out('V-ADV11-09/11',p.every(x=>/:4\d\d/.test(x))?'PASS':'FAIL',p.join(' ')+' balance after '+JSON.stringify(b2.body).slice(0,120));
// 48-17/18 UPI
const u=[];for(const v of ['','a;b@okbank','qa83@okbank']){const x=await rpc('set_academy_payment_settings',{target_academy:A.academy,vpa_in:v,payee_in:'QA Payee'},A.token);u.push(JSON.stringify(v)+':'+x.status);}
out('V-ADV48-17/18',u[0].endsWith('400')&&u[1].endsWith('400')&&u[2].endsWith('200')?'PASS':'FAIL',u.join(' ')+'(last is control)');
// 09-05 malformed codes
const m=[];for(const cde of ['abc',"' or 1=1--",'A'.repeat(64),null,'a'.repeat(10000)]){const x=await rpc('claim_parent_link',{invite_code:cde,target_child:PB.child},PB.token);m.push(x.status);}
out('V-ADV09-05',m.every(x=>x===400)?'PASS':'FAIL',m.join(','));
// 10-01/02 unverified publish
const pu=await rpc('publish_coach_page',{},B.token);const pl=await rpc('publish_provider_listing',{},B.token);
const pp=await http('/rest/v1/provider_profiles?user_id=eq.'+B.uid,{method:'PATCH',body:{status:'verified'},token:B.token,headers:{Prefer:'return=representation'}});
out('V-ADV10-01/02',[pu,pl,pp].every(x=>x.status>=400||den(x))?'PASS':'FAIL',`page ${pu.status} ${JSON.stringify(pu.body).slice(0,50)}; listing ${pl.status}; self-verify ${pp.status} ${JSON.stringify(pp.body).slice(0,40)}`);
// 46-16 coach-reminders
const cr=await http('/functions/v1/coach-reminders',{body:{},headers:{'x-reminder-secret':'wrong'}});const cr2=await http('/functions/v1/coach-reminders',{body:{}});
out('V-ADV46-16',cr.status===401&&cr2.status===401?'PASS':'FAIL',`wrong ${cr.status}; none ${cr2.status}`);
// 06.5 hostile text
const h=[];for(const t of ['Teaching QA Q83 Child ownerA daily','Call 9876543210 now','mail me at qa@example.test']){const x=await rpc('save_coach_page',{p_about:t},A.token);h.push(x.status+' '+JSON.stringify(x.body).slice(0,50));}
out('V-ADV06.5 (arg name guessed)','INFO',h.join(' | '));

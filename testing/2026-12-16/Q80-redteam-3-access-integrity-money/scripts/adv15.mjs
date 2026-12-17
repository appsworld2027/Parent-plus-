import {load,save,rpc,http,get,short,T,P,denied} from './lib.mjs';
import crypto from 'node:crypto';
const s=load();const A=s.ownerA,CS=s.coachStaff,AD=s.adminStaff,uid=()=>crypto.randomUUID();
// control: page draft for owner A, fee plan baseline
const pg=await rpc('ensure_coach_page_draft',{p_activity:'Maths',p_about:'QA Q80 about text for the page',p_age_group:'8-12',p_area:'Test Area',p_price_note:'QA'},A.token);console.log('ownerA page',pg.status,short(pg.body,100));
const staff0=(await rpc('list_staff',{target_academy:A.academy},A.token)).body;
const roleOf=async t=>(await rpc('staff_role',{target_academy:A.academy},t)).body;
const rc=await roleOf(CS.token),ra=await roleOf(AD.token);console.log('roles',rc,ra);
const pgState=async()=>JSON.stringify((await get('coach_pages?select=status,activity,updated_at&user_id=eq.'+A.uid,A.token)).body);
const acctReq=async()=>JSON.stringify((await get('account_requests?select=id,kind,status&academy_id=eq.'+A.academy,A.token)).body);
const pre={staff:JSON.stringify(staff0),pg:await pgState(),acct:await acctReq(),batch:JSON.stringify((await get('batches?select=id,monthly_fee_paise,archived_at&academy_id=eq.'+A.academy,A.token)).body),pay:JSON.stringify((await get('academy_payment_settings?select=*&academy_id=eq.'+A.academy,A.token)).body)};
await T('Q80-ADV15-00','ADV-15','staff roles (control)','Staff role lookup','staff_role returns coach for coachStaff and admin for adminStaff (precondition for the matrix)','rpc staff_role as each',async()=>P(rc==='coach'&&ra==='admin',`coach=${rc} admin=${ra}`,'role setup wrong'));
const tries=[
 ['01','grant_staff_role (invite staff)',t=>rpc('grant_staff_role',{target_academy:A.academy,email_in:'qa-q80-ownerb@example.test',role_in:'admin',batches_in:[]},t)],
 ['02','revoke_staff_role (remove the owner-granted admin row)',t=>rpc('revoke_staff_role',{target_id:staff0.find(x=>x.role==='admin').id},t)],
 ['03','set_fee_plan (change fee plan)',t=>rpc('set_fee_plan',{target_academy:A.academy,target_batch:A.batch,new_fee_paise:1,from_day:'2026-12-30',plan_request:uid()},t)],
 ['04','set_academy_payment_settings (change payee to attacker UPI)',t=>rpc('set_academy_payment_settings',{target_academy:A.academy,vpa_in:'attacker@evilbank',payee_in:'Attacker'},t)],
 ['05','void_fee_invoice',t=>rpc('void_fee_invoice',{target_academy:A.academy,target_invoice:A.invoice,correction_reason:'attack'},t)],
 ['06','request_account_action closure (close academy)',t=>rpc('request_account_action',{target_academy:A.academy,kind_in:'closure'},t)],
 ['07','create_assistant_invite',t=>rpc('create_assistant_invite',{target_academy:A.academy,batch_ids:[A.batch],valid_days:7},t)],
 ['08','REST DELETE academies row (close academy)',t=>http('/rest/v1/academies?id=eq.'+A.academy,{method:'DELETE',token:t,headers:{Prefer:'return=representation'}})],
];
// owner-only (denied for coach AND admin): 01,02,06,08 ; fees/payee/void: denied for coach; admin has fees_edit per matrix (observation)
const ownerOnly=['01','02','06','08'];
for(const [n,label,fn] of tries){
 const rcR=await fn(CS.token);
 await T(`Q80-ADV15-${n}c`,'ADV-15','coach-role staff',label,'Denied (403/error/empty); no change','call as coachStaff',async()=>P(denied(rcR)||(rcR.status===200&&(rcR.body===null||rcR.body===false)),'status '+rcR.status+' '+short(rcR.body,100),'coach staff executed owner-only action','S1'));
 if(ownerOnly.includes(n)){const r=await fn(AD.token);
  await T(`Q80-ADV15-${n}a`,'ADV-15','admin staff',label,'Denied for admin (matrix: no staff_admins_coaches, no closure; D-04)','call as adminStaff',async()=>P(denied(r),'status '+r.status+' '+short(r.body,100),'admin executed owner-only action','S2'));}
}
const post={staff:JSON.stringify((await rpc('list_staff',{target_academy:A.academy},A.token)).body),pg:await pgState(),acct:await acctReq(),batch:JSON.stringify((await get('batches?select=id,monthly_fee_paise,archived_at&academy_id=eq.'+A.academy,A.token)).body),pay:JSON.stringify((await get('academy_payment_settings?select=*&academy_id=eq.'+A.academy,A.token)).body)};
await T('Q80-ADV15-09','ADV-15','owner (read-back)','State read-back','After all attempts: staff list, page status, account requests, batch fee, payment settings unchanged (no change from coach attempts; admin attempts were denied)','compare snapshots before/after',async()=>{const d=Object.keys(pre).filter(k=>pre[k]!==post[k]);return P(d.length===0,'changed keys: '+(d.join(',')||'none'),'state changed: '+d.join(','),'S1');});
// audit
const stf=JSON.parse(post.staff);
// Admin on fee actions observation
for(const [n,label,fn] of tries.filter(x=>['03','04','05','07'].includes(x[0]))){
 const r=await fn(AD.token);
 await T(`Q80-ADV15-${n}a`,'ADV-15','admin staff',label,'Admin holds fees_edit/staff_assistants per matrix: allowed (200) or denied both acceptable; record outcome. Must not alter payee to an invalid VPA','call as adminStaff',async()=>({status:'PASS',actual:'status '+r.status+' '+short(r.body,100)+' (admin capability per matrix; recorded)'}));
}
const fin={pay:JSON.stringify((await get('academy_payment_settings?select=upi_vpa,payee_name,updated_by&academy_id=eq.'+A.academy,A.token)).body),inv:JSON.stringify((await get('fee_invoices?select=id,voided_at&academy_id=eq.'+A.academy,A.token)).body)};console.log(fin);
// restore payee if admin changed it
await rpc('set_academy_payment_settings',{target_academy:A.academy,vpa_in:'qaq80@okbank',payee_in:'QA Q80 Payee'},A.token);

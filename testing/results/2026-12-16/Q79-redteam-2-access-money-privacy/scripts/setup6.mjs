import {load,save,rpc,http,get} from './lib.mjs';
import crypto from 'node:crypto';
const s=load();
for(const o of ['ownerA','ownerB']){
 const en=await get('enrolments?select=id&student_id=eq.'+s[o].student,s[o].token);s[o].enrolment=en.body[0].id;
 const inv=crypto.randomUUID();
 const r=await rpc('create_fee_invoice',{target_academy:s[o].academy,target_invoice:inv,target_enrolment:s[o].enrolment,month_start:'2026-12-01',due_date:'2026-12-10',expected_fee_paise:100000},s[o].token);
 console.log('inv',o,r.status,JSON.stringify(r.body).slice(0,200));s[o].invoice=inv;
}
let r=await rpc('grant_staff_role',{target_academy:s.ownerA.academy,email_in:s.coachStaff.email,role_in:'coach',batches_in:[s.ownerA.batch]},s.ownerA.token);console.log('grant',r.status,JSON.stringify(r.body).slice(0,200));
save(s);
console.log(JSON.stringify(s.flagCoach.uid));

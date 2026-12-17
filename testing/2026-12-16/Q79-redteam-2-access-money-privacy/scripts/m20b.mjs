import {load,rpc,short} from './lib.mjs';import crypto from 'node:crypto';
const s=load();const A=s.ownerA;
const bad=rpc('create_fee_invoice',{target_academy:A.academy,target_invoice:crypto.randomUUID(),target_enrolment:A.enrolment,month_start:'2027-02-01',due_date:'2027-02-10',expected_fee_paise:1},A.token);
await new Promise(r=>setTimeout(r,3000));
const t=Date.now();const good=await rpc('save_student_profile',{target_academy:A.academy,target_student:crypto.randomUUID(),student_name:'QA Q79 Child Y',age_years:9,guardian_name:'G',guardian_email:null,guardian_phone:'9000000003',batch_ids:[A.batch],student_level:'unassessed'},A.token);
console.log('concurrent write on same academy',good.status,short(good.body,80),Date.now()-t,'ms');
console.log('bad',(await bad).status);

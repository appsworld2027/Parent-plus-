import {load,rpc,get,short} from './lib.mjs';import crypto from 'node:crypto';
const s=load();const A=s.ownerA;
const t=Date.now();let x=await rpc('get_fee_invoice',{target_academy:A.academy,target_invoice:A.invoice},A.token);console.log('read',x.status,Date.now()-t);
for(const f of [100000,1]){const t=Date.now();x=await rpc('create_fee_invoice',{target_academy:A.academy,target_invoice:crypto.randomUUID(),target_enrolment:A.enrolment,month_start:'2027-01-01',due_date:'2027-01-10',expected_fee_paise:f},A.token);console.log(f,x.status,short(x.body,150),Date.now()-t,'ms');}

import {load,rpc,get,rec,short} from './lib.mjs';import crypto from 'node:crypto';
const s=load();const B=s.ownerb;const today='2027-01-15';
const a=await rpc('set_fee_plan',{target_academy:B.academy,target_batch:B.batch,new_fee_paise:9999999900,from_day:today,plan_request:crypto.randomUUID()},B.token);
const c=await rpc('set_fee_plan',{target_academy:B.academy,target_batch:B.batch,new_fee_paise:120000,from_day:today,plan_request:crypto.randomUUID()},B.token);
const c2=await rpc('set_fee_plan',{target_academy:B.academy,target_batch:B.batch,new_fee_paise:120000,from_day:today,plan_request:crypto.randomUUID()},B.token);
console.log(a.status,short(a.body),c.status,short(c.body),c2.status,short(c2.body));
rec('QA-DEF-6314',a.status>=400&&c.status<300?'FIXED ON THIS BUILD':'STILL FAILS',`set_fee_plan Rs 9,99,99,999 (99999999 rupees = 9999999900 paise) from ${today}: HTTP ${a.status} ${short(a.body,60)}; same-day correction to Rs 1,200: HTTP ${c.status} ${short(c.body,100)}; repeated: HTTP ${c2.status} ${short(c2.body,100)}`,{surface:'set_fee_plan RPC (fee plan screen)'});

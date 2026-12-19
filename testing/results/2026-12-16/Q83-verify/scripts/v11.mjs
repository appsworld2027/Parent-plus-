import {load,rpc,out,short} from './lib.mjs';
import crypto from 'node:crypto';
const s=load();const A=s.ownerA,B=s.ownerB,PA=s.parentA;
const mk=(amt)=>({target_academy:A.academy,target_invoice:s.inv,payment_request:crypto.randomUUID(),payment_amount:amt,payment_date:'2026-12-17',payment_method:'cash',payment_reference:'QA83'});
const res=[];
for(const [n,t] of [['anon',undefined],['parentA',PA.token],['coachB',B.token]]){const x=await rpc('record_manual_fee_payment',mk(100),t);res.push(n+':'+x.status+' '+short(x.body,50));}
out('V-ADV19-08 corrected (record_manual_fee_payment w/ full signature)',res.every(r=>/:(401|403)/.test(r))?'PASS':'FAIL',res.join(' | '));
const neg=[];for(const amt of [-500,'100000000000000000000',0]){const x=await rpc('record_manual_fee_payment',mk(amt),A.token);neg.push(amt+':'+x.status+' '+short(x.body,60));}
out('V-ADV11-09/11 corrected',neg.every(r=>/:(400|422)/.test(r))?'PASS':'FAIL',neg.join(' | '));
const ctl=await rpc('record_manual_fee_payment',mk(25000),A.token);out('ctl owner valid payment',ctl.status,short(ctl.body,80));

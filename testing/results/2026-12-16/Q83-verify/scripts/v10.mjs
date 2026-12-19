import {load,rpc,out,short} from './lib.mjs';
import crypto from 'node:crypto';
const s=load();const A=s.ownerA;
const x=await rpc('record_manual_fee_payment',{target_academy:A.academy,target_invoice:s.inv,payment_amount:-500,payment_request:crypto.randomUUID()},A.token);
console.log(JSON.stringify(x.body));

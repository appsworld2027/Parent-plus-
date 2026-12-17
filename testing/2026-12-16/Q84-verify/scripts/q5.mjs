import {load,get,rpc,short,signin,uuid} from './lib.mjs';
await signin('coach');const C=load().coach;
const t=Date.now();const r=await rpc('record_manual_fee_payment',{target_academy:C.academy,target_invoice:C.invo.a2,payment_request:uuid(),payment_amount:5000000,payment_date:'2026-12-17',payment_method:'cash',payment_reference:'q84-over'},C.token);console.log('overpay a2 (50000 rupees vs 900 bal)',r.status,short(r.body,100),Date.now()-t,'ms');
const t2=Date.now();const r2=await rpc('record_manual_fee_payment',{target_academy:C.academy,target_invoice:C.invo.b1,payment_request:uuid(),payment_amount:1000,payment_date:'2026-12-17',payment_method:'cash',payment_reference:'q84-b1small'},C.token);console.log('small on b1',r2.status,short(r2.body,100),Date.now()-t2,'ms');

import {load,get,rpc,short,signin,uuid} from './lib.mjs';
await signin('coach');const C=load().coach;
const t=Date.now();const r=await rpc('record_manual_fee_payment',{target_academy:C.academy,target_invoice:C.invo.a2,payment_request:uuid(),payment_amount:10000,payment_date:'2026-12-17',payment_method:'cash',payment_reference:'q84-small'},C.token);console.log('small valid a2',r.status,short(r.body,80),Date.now()-t,'ms');

import {load,get,rpc,short,signin,uuid} from './lib.mjs';
await signin('coach');const C=load().coach;
console.log(short((await get('fee_payments?select=id,amount_paise,invoice_id&invoice_id=eq.'+C.invo.b1,C.token)).body,300));
console.log(short((await get('fee_invoice_balances?select=id,paid_paise,balance_paise&id=eq.'+C.invo.b1,C.token)).body,200));
const t=Date.now();const r=await rpc('record_manual_fee_payment',{target_academy:C.academy,target_invoice:C.invo.b1,payment_request:uuid(),payment_amount:5000000000,payment_date:'2026-12-17',payment_method:'cash',payment_reference:'x'},C.token);console.log('5e9 paise',r.status,short(r.body,100),Date.now()-t,'ms');
const t2=Date.now();const r2=await rpc('record_manual_fee_payment',{target_academy:C.academy,target_invoice:C.invo.b1,payment_request:uuid(),payment_amount:200000,payment_date:'2026-12-17',payment_method:'cash',payment_reference:'x'},C.token);console.log('over balance 2000',r2.status,short(r2.body,100),Date.now()-t2,'ms');

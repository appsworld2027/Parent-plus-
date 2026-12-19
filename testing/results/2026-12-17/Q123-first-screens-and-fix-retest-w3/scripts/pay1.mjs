import {rpc,get,load,save,uuid,short} from './lib.mjs';const s=load();const O=s.owner;
const inv=(await get('fee_invoice_balances?select=id&academy_id=eq.'+O.academy,O.token)).body[0].id;O.inv=inv;
const r=await rpc('record_manual_fee_payment',{target_academy:O.academy,target_invoice:inv,payment_request:uuid(),payment_amount:40000,payment_date:'2026-12-17',payment_method:'cash',payment_reference:'QA123-part'},O.token);console.log('part',r.status,short(r.body));save(s);

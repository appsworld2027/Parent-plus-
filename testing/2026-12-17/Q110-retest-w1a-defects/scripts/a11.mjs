import {load,rpc,get,short} from './lib.mjs';import crypto from 'node:crypto';
const s=load();const A=s.ownera;
const cl=(await get('fee_payment_claims?select=id,status&invoice_id=eq.'+A.inv,A.token)).body;console.log(short(cl));
const cf=await rpc('confirm_upi_claim',{target_academy:A.academy,target_claim:cl[0].id,payment_request:crypto.randomUUID(),received_paise:60000},A.token);console.log(cf.status,short(cf.body));
const b=await get('fee_invoice_balances?select=amount_paise,paid_paise,balance_paise&id=eq.'+A.inv,A.token);console.log(short(b.body));
const pays=await get('fee_payments?select=id,amount_paise,method&invoice_id=eq.'+A.inv,A.token);console.log(short(pays.body,300));

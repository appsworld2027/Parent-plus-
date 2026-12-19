import {load,save,rpc,get,http,rec,short,signin} from './lib.mjs';
import crypto from 'node:crypto';
const s=load();const A=s.ownera;const P=await signin('parenta');
const iv=crypto.randomUUID();const sh=(l,r)=>console.log(l,r.status,short(r.body,160));
sh('inv',await rpc('create_fee_invoice',{target_academy:A.academy,target_invoice:iv,target_enrolment:A.enr,month_start:'2026-12-01',due_date:'2026-12-20',expected_fee_paise:100000},A.token));
sh('pay40',await rpc('record_manual_fee_payment',{target_academy:A.academy,target_invoice:iv,payment_request:crypto.randomUUID(),payment_amount:40000,payment_date:'2026-12-17',payment_method:'cash',payment_reference:'Q110cash'},A.token));
s.ownera.inv=iv;save(s);
const b=await get('fee_invoice_balances?select=id,amount_paise,paid_paise,balance_paise&id=eq.'+iv,A.token);console.log(short(b.body));

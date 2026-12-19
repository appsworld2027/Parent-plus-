import {load,get,short} from './lib.mjs';
const s=load();const F=s.flagCoach;
for(const t of ['fee_invoices?select=*&limit=1','fee_invoice_balances?select=*&limit=1','fee_plans?select=*&limit=1','fee_plan_changes?select=*&limit=1','academy_payment_settings?select=*&limit=1'])console.log(t,short((await get(t,F.token)),250));

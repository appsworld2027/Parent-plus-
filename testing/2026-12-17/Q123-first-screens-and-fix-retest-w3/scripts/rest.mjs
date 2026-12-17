import {get,load,short} from './lib.mjs';const s=load();
const r=await get('fee_invoice_balances?select=*&academy_id=eq.'+s.owner.academy,s.owner.token);console.log(short(r.body,1500));

import {rpc,get,load,save,uuid,short} from './lib.mjs';const s=load();const O=s.owner;
let r=await rpc('confirm_upi_claim',{target_academy:O.academy,target_claim:'83a56d2b-91b9-4bc8-9607-7c02cb244cec',payment_request:uuid(),received_paise:null},O.token);console.log('confirm',r.status,short(r.body,300));
r=await get('fee_invoice_balances?select=amount_paise,paid_paise,balance_paise&academy_id=eq.'+O.academy,O.token);console.log(short(r.body));

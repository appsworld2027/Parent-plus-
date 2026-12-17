import crypto from 'node:crypto';
import {load,rpc,T,P} from './lib.mjs';
const s=load();const A=s.ownerA,PA=s.parentA;
const pay=await rpc('record_manual_fee_payment',{target_academy:A.academy,target_invoice:A.invoice,payment_request:crypto.randomUUID(),payment_amount:25000,payment_date:'2026-12-16',payment_method:'cash',payment_reference:'Q80'},A.token);
const t3=await rpc('get_fee_payment_target',{target_invoice:A.invoice},PA.token);
await T('Q80-ADV48-24','ADV-48','coach + parent','Amount follows balance','After a manual payment of 25000, the parent payment target amount is the balance 75000 (never the original, never negative)','record_manual_fee_payment 25000; get_fee_payment_target as parent',async()=>P(pay.status<300&&t3.body.amount_paise===75000,`pay ${pay.status}; amount ${t3.body.amount_paise}`,'amount not balance','S2'));
import fs from 'node:fs';
const out=fs.readFileSync(new URL('../evidence/adv48_upiLink_output.txt',import.meta.url),'utf8');
await T('Q80-ADV48-25','ADV-48','client link builder (src/fees/upiLink.ts)','Generated upi:// link','Valid input gives link with exactly pa, pn, am (balance), cu=INR, tn; special characters in payee/note are percent-encoded so they cannot add parameters; invalid VPA / zero / max amount give no link','run upiLink() on 7 input cases via node --experimental-strip-types',async()=>{const l=out.trim().split('\n');const ok=l[0].includes('pa=qaq80%40okbank&pn=QA%20Q80%20Payee&am=750.00&cu=INR&tn=')&&l[1].includes('pn=A%26pa%3Devil%40x')&&l[2].includes('tn=n%26am%3D999')&&l[3].endsWith('null')&&l[4].endsWith('null')&&l[5].endsWith('null')&&l[6].endsWith('null');return P(ok,'7 cases: link encoded/null as expected','link injection possible','S2');});

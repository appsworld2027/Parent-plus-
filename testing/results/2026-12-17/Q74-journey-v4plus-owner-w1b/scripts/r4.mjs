import {signin,get,http,short} from './q.mjs';
const c=await signin('qa-q74-owner@example.test');const pa=await signin('qa-q74-parenta@example.test');
const scr=await get('growth_scenarios?select=*',c.token);console.log('owner scenarios',short(scr).slice(0,500));
console.log('parentA scenarios',short(await get('growth_scenarios?select=id',pa.token)));
console.log('anon scenarios',short(await get('growth_scenarios?select=id',undefined)));
const b=(await get('batches?select=name,monthly_fee_paise',c.token)).body;console.log(JSON.stringify(b));
console.log('invoices',short(await get('fee_invoices?select=id',c.token)));
console.log('parentA persona/other',short(await get('coach_persona?select=prefs',pa.token)));

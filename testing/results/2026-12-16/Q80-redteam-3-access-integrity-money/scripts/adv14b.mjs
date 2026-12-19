import {load,get,http,short,T,P} from './lib.mjs';
const s=load();const F=s.flagCoach;
const snap=async()=>JSON.stringify({inv:(await get('fee_invoices?select=*&academy_id=eq.'+F.academy+'&order=id',F.token)).body,batch:(await get('batches?select=id,monthly_fee_paise&academy_id=eq.'+F.academy,F.token)).body,pay:(await get('academy_payment_settings?select=*&academy_id=eq.'+F.academy,F.token)).body});
const b=await snap();await http('/rest/v1/growth_scenarios',{body:{name:'QA Q80 swap',batches:9,students_per_batch:30,fee_per_month:4999},token:F.token}); // may hit limit 20; either way no fee change
const a=await snap();
await T('Q80-ADV14-02','ADV-14','coach flag-on','Fee tables read-back','fee_invoices, batch monthly fee and payment settings identical before and after a scenario save attempt (zero changes to real fee tables)','snapshot fee_invoices, batches, academy_payment_settings before/after',async()=>P(b===a&&b.includes('100000'),`identical=${b===a} len=${b.length}`,'real fee data changed'));

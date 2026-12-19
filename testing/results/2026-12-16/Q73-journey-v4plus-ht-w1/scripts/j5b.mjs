import {signin,rpc,get,short} from './q.mjs';
import fs from 'node:fs';
const c=await signin('qa-q73-coach@example.test');const pa=await signin('qa-q73-parenta@example.test');
const o={};
o.scen=(await get('growth_scenarios?select=id,name,user_id',c.token)).body;
o.batches=(await get('batches?select=name,monthly_fee_paise',c.token)).body;
o.inv=(await get('fee_invoices?select=id',c.token)).body;
o.parentSees=(await get('growth_scenarios?select=id,name',pa.token));
o.parentInsert=(await http2());
async function http2(){const {http}=await import('./q.mjs');return http('/rest/v1/growth_scenarios',{body:{name:'x',user_id:c.uid},token:pa.token});}
o.parentInv=(await rpc('list_parent_fee_invoices',{},pa.token));
console.log(short(o));
fs.writeFileSync('../evidence/Q73-J5-10--after-sim.json',short(o));

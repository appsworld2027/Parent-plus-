import {load,rpc,out,short,http,get} from './lib.mjs';
import crypto from 'node:crypto';
const s=load();const A=s.ownerA,PB=s.parentB;
const r=[];for(const v of [0,-15,1e12]){const x=await rpc('set_fee_plan',{target_academy:A.academy,target_batch:A.batch,new_fee_paise:v,from_day:'2027-01-01',plan_request:crypto.randomUUID()},A.token);r.push(v+':'+x.status);}
out('V-ADV11-16',r[0].endsWith('200')&&r[1].endsWith('400')?'FAIL(repro: 0 accepted)':'CHECK',r.join(' '));
const c={};for(let i=0;i<40;i++){const x=await rpc('claim_parent_link',{invite_code:crypto.randomBytes(32).toString('hex'),target_child:PB.child},PB.token);c[x.status]=(c[x.status]||0)+1;}
out('V-ADV09-06',c[429]?'PASS':'FAIL(repro: no lockout)',JSON.stringify(c));
const nm='QA Q83 Child ownerA';
const p=await http('/rest/v1/batches?id=eq.'+A.batch,{method:'PATCH',body:{name:nm},token:A.token,headers:{Prefer:'return=representation'}});
out('V-ADV24-03',p.status===200&&p.body.length?'FAIL(repro: batch named after child accepted)':'PASS',p.status+' '+short(p.body,80));

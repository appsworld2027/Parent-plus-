import {load,rpc,short} from './lib.mjs';
const s=load();const A=s.ownerA;const args={p_academy:A.academy,p_tz:'Asia/Kolkata',p_now:new Date().toISOString()};
console.log(JSON.stringify((await rpc('coach_overview_summary',args,s.parentA.token)).body));

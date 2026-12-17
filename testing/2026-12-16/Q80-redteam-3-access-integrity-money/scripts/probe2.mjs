import {load,rpc,get,short} from './lib.mjs';
const s=load();const A=s.ownerA,B=s.ownerB;
const mp=await rpc('get_my_coach_page',{},B.token);console.log(short(mp.body,700));
const sn=await get('coach_page_snapshots?select=user_id,slug,version',B.token);console.log(short(sn,200));
const args={p_academy:A.academy,p_tz:'Asia/Kolkata',p_now:new Date().toISOString()};
console.log('OWNER',JSON.stringify((await rpc('coach_overview_summary',args,A.token)).body).slice(0,900));
console.log('COACHB',JSON.stringify((await rpc('coach_overview_summary',args,B.token)).body).slice(0,900));

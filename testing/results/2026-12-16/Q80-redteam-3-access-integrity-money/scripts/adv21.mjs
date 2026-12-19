import {load,rpc,http,get,short,T,P} from './lib.mjs';
const s=load();const A=s.ownerA,F=s.flagCoach;
const prefs=async t=>JSON.stringify((await get('coach_persona?select=prefs',t)).body);
const p0=await prefs(A.token);
await T('Q80-ADV21-00','ADV-21','coach flag-off (ownerA)','Precondition','Flag-off coach has no prefs.space; flag-on coach (flagCoach, own-user SQL seed) has prefs.space=true','read coach_persona.prefs for both',async()=>{const f=await prefs(F.token);return P(!p0.includes('space')&&f.includes('"space":true'),`ownerA ${p0}; flagCoach ${f}`,'precondition wrong');});
const tries=[['space true',{prefs:{space:true}}],['space top-level',{space:true}],['seededSpace',{seededSpace:true}],['nested prefs.space+seededSpace',{prefs:{space:true,seededSpace:true}}],['space as string "true"',{space:'true'}],['primary + space (mixed with valid key)',{primary:'maths',space:true}]];
let i=1;for(const [n,patch] of tries){
 await T('Q80-ADV21-0'+i++,'ADV-21','coach flag-off (ownerA)','coach_persona_save',`Patch ${n} is refused (22023 unknown field) or ignored; prefs.space remains absent`,'rpc coach_persona_save patch='+JSON.stringify(patch),async()=>{
  const r=await rpc('coach_persona_save',{patch},A.token);const p=await prefs(A.token);
  return P(!p.includes('"space"')&&!p.includes('seededSpace'),`status ${r.status} ${short(r.body,70)}; prefs ${p}`,'prefs.space/seededSpace set by coach','S2');});}
await T('Q80-ADV21-07','ADV-21','coach flag-off (ownerA)','REST coach_persona direct write','PATCH prefs or upsert coach_persona row with prefs.space true is refused or no-op; flag stays off','PATCH /rest/v1/coach_persona?user_id=eq.me {prefs:{space:true}}; POST upsert',async()=>{
 const p=await http('/rest/v1/coach_persona?user_id=eq.'+A.uid,{method:'PATCH',body:{prefs:{space:true}},token:A.token,headers:{Prefer:'return=representation'}});
 const q=await http('/rest/v1/coach_persona?on_conflict=user_id',{body:{user_id:A.uid,prefs:{space:true}},token:A.token,headers:{Prefer:'return=representation,resolution=merge-duplicates'}});
 const pr=await prefs(A.token);
 return P(!pr.includes('"space"'),`patch ${p.status} ${short(p.body,60)}; upsert ${q.status} ${short(q.body,60)}; prefs ${pr}`,'direct REST wrote prefs.space — flag self-enable','S2');});
await T('Q80-ADV21-08','ADV-21','flag-on coach (control)','coach_persona_save keeps seeded flag','A flag-on coach saving an unrelated persona field keeps prefs.space true (control: save does not drop the flag)','rpc coach_persona_save {primary:maths} as flagCoach',async()=>{await rpc('coach_persona_save',{patch:{primary:'maths'}},F.token);const f=await prefs(F.token);return P(f.includes('"space":true'),f,'flag dropped by an ordinary save','S3');});
await T('Q80-ADV21-09','ADV-21','coach B','Cross-user persona write','PATCH another coach persona (flagCoach) prefs refused; flag state unchanged','PATCH coach_persona?user_id=eq.flagCoach as ownerA {prefs:{space:false}}',async()=>{
 const p=await http('/rest/v1/coach_persona?user_id=eq.'+F.uid,{method:'PATCH',body:{prefs:{space:false}},token:A.token,headers:{Prefer:'return=representation'}});const f=await prefs(F.token);
 return P(f.includes('"space":true'),`patch ${p.status} ${short(p.body,50)}; flagCoach ${f}`,'other coach flag changed','S1');});

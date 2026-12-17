import {load,rpc,http,get,short,T,P} from './lib.mjs';
const s=load();const B=s.ownerB;
await rpc('coach_persona_save',{patch:{displayName:'Kavya Pillai',primary:'maths'}},B.token);
const prefs=async()=>JSON.stringify((await get('coach_persona?select=prefs',B.token)).body);
const before=await prefs();
const p=await http('/rest/v1/coach_persona?user_id=eq.'+B.uid,{method:'PATCH',body:{prefs:{space:true,seededSpace:true,primary:'maths'}},token:B.token,headers:{Prefer:'return=representation'}});
const after=await prefs();
await T('Q80-ADV21-10','ADV-21','coach flag-off (ownerB, rerun on a second account)','REST coach_persona direct PATCH (re-run to rule out flake)','PATCH own coach_persona.prefs with {space:true} is refused or ignored; prefs.space stays absent','PATCH /rest/v1/coach_persona?user_id=eq.me {prefs:{space:true,seededSpace:true}} then read back',async()=>P(!after.includes('"space"'),`before ${before}; patch ${p.status}; after ${after}`,'coach self-enabled the V4+ Space flag by direct REST write','S2'));
// reset own rows to flag-off (own accounts only)
for(const k of ['ownerA','ownerB']){await http('/rest/v1/coach_persona?user_id=eq.'+s[k].uid,{method:'PATCH',body:{prefs:{primary:'maths'}},token:s[k].token});}

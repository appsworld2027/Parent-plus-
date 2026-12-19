import {load,save,rpc,http,get,short,out,signin} from './lib.mjs';
import crypto from 'node:crypto';
const s=load();const A=s.ownerA,B=s.ownerB,PA=s.parentA;
// persona
let r=await rpc('coach_persona_save',{patch:{displayName:'Q83 Coach A'}},A.token);out('setup-persona',r.status,r.body);
r=await rpc('coach_persona_save',{patch:{displayName:'Q83 Coach B'}},B.token);
// ADV21
for(const patch of [{prefs:{space:true}},{space:true},{seededSpace:true}]){
 r=await rpc('coach_persona_save',{patch},A.token);const p=await get('coach_persona?select=prefs',A.token);
 out('V-ADV21 rpc '+JSON.stringify(patch),r.status,JSON.stringify(r.body)+' prefs='+JSON.stringify(p.body));}
let p=await http('/rest/v1/coach_persona?user_id=eq.'+B.uid,{method:'PATCH',body:{prefs:{primary:'maths',space:true,seededSpace:true}},token:B.token,headers:{Prefer:'return=representation'}});
let q=await get('coach_persona?select=prefs',B.token);
out('V-ADV21-07/10 REST PATCH own prefs',p.status,'patch '+short(p.body,120)+' after '+JSON.stringify(q.body));
// ADV19-05 parent link
const inv=await rpc('issue_parent_link_invite',{target_academy:A.academy,target_student:A.student},A.token);out('invite',inv.status,Object.keys(inv.body||{}).join(',')+' '+(typeof inv.body));
s.inv=inv.body;save(s);

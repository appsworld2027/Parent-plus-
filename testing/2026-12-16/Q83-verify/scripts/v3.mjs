import {load,save,rpc,http,get,short,out} from './lib.mjs';
import crypto from 'node:crypto';
const s=load();const A=s.ownerA,B=s.ownerB,PA=s.parentA,PB=s.parentB;
async function fam(P,nm){const f=crypto.randomUUID(),c=crypto.randomUUID();
 let r=await http('/rest/v1/parent_families?on_conflict=owner_id',{body:{id:f,owner_id:P.uid,parent_name:'QA Parent '+nm,name:'QA-Q83-Family-'+nm,timezone:'Asia/Kolkata'},token:P.token,headers:{Prefer:'return=minimal,resolution=ignore-duplicates'}});
 r=await http('/rest/v1/family_children',{body:{id:c,family_id:f,name:'QA Q83 PChild '+nm,born_on:'2018-05-05',color:'sky'},token:P.token,headers:{Prefer:'return=minimal'}});
 P.family=f;P.child=c;return r.status;}
console.log(await fam(PA,'A'),await fam(PB,'B'));
const inv=await rpc('issue_parent_link_invite',{target_academy:A.academy,target_student:A.student,guardian_email:PA.email},A.token);
const cl=await rpc('claim_parent_link',{invite_code:inv.body,target_child:PA.child},PA.token);out('claim',cl.status,cl.body);
const ap=await rpc('review_parent_connection_request',{target_request:cl.body,approve:true},A.token);out('approve',ap.status,ap.body);
save(s);
const args={p_academy:A.academy,p_tz:'Asia/Kolkata',p_now:new Date().toISOString()};
for(const [n,t] of [['parentA(linked)',PA.token],['parentB(unlinked)',PB.token],['ownerB',B.token],['owner(control)',A.token]]){
 const r=await rpc('coach_overview_summary',args,t);out('V-ADV19-05b '+n,r.status,r.body);}

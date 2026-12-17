import {load,save,rpc,http,get,short,out} from './lib.mjs';
const s=load();const A=s.ownerA,B=s.ownerB,PA=s.parentA,PB=s.parentB;
const inv=await rpc('issue_parent_link_invite',{target_academy:A.academy,target_student:A.student,guardian_email:PA.email},A.token);out('invite',inv.status,typeof inv.body==='string'?'code ok':inv.body);
const cl=await rpc('claim_parent_link',{invite_code:inv.body},PA.token);out('claim',cl.status,cl.body);
s.code=inv.body;save(s);
const now=new Date().toISOString();
const args={p_academy:A.academy,p_tz:'Asia/Kolkata',p_now:now};
for(const [n,t] of [['anon',undefined],['parentA(linked)',PA.token],['parentB(unlinked)',PB.token],['ownerB',B.token],['owner(control)',A.token]]){
 const r=await rpc('coach_overview_summary',args,t);out('V-ADV19-05 '+n,r.status,r.body);}

import {load,save,rpc} from './lib.mjs';
const s=load();
const em={ownerA:s.parentA.email,ownerB:s.parentB.email,flagCoach:null};
for(const k of ['ownerA','ownerB']){
  const inv=await rpc('issue_parent_link_invite',{target_academy:s[k].academy,target_student:s[k].student,guardian_email:em[k]},s[k].token);
  console.log('invite',k,inv.status,JSON.stringify(inv.body).slice(0,200).replace(/[a-f0-9]{64}/g,'[code]'));
  s[k].invite=inv.body;
}
save(s);

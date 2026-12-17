import {rpc,load,save,short} from './lib.mjs';
const s=load();const C=s.coach;
const r=await rpc('issue_parent_link_invite',{target_academy:C.academy,target_student:C.kids.d1,guardian_email:'qa-q119-parentg@example.test'},C.token);console.log(r.status);C.inv.d1_g=r.body;save(s);

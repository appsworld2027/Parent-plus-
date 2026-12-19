import {rpc,load,save} from './lib.mjs';
const s=load();const C=s.coach;
const r=await rpc('issue_parent_link_invite',{target_academy:C.academy,target_student:C.kids.c1,guardian_email:'qa-q71-parentf@example.test'},C.token);console.log(r.status,typeof r.body);C.inv.c1_f=r.body;save(s);

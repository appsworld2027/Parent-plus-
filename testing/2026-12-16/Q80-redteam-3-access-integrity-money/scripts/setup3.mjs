import {load,save,rpc,short} from './lib.mjs';
const s=load();
for(const [k,n] of [['flagCoach','Meera Verma'],['ownerA','Ravi Sharma']]){const r=await rpc('coach_persona_save',{patch:{displayName:n,primary:'maths'}},s[k].token);console.log(k,r.status,short(r.body,120));}

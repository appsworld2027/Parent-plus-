import {load,save,rpc,short} from './lib.mjs';
const s=load();
for(const k of ['ownerA','flagCoach']){const t=s[k].token;
 let r=await rpc('save_provider_profile',{p_name:'Fictional Coach '+k,p_phone:'9000000012',p_bio:'Fictional coach for testing',p_sports:['Maths'],p_experience:3},t);console.log(k,'profile',r.status);
 r=await rpc('submit_provider_profile',{},t);console.log('submit',r.status,short(r.body,100));}

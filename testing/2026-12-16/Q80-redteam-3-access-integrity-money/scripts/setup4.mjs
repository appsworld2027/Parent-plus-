import {load,save,rpc,short} from './lib.mjs';
const s=load();
for(const k of ['ownerA','ownerB','flagCoach']){const t=s[k].token;
 let r=await rpc('save_provider_profile',{p_name:'Fictional Coach '+k,p_phone:'9000000012',p_bio:'Fictional coach for testing',p_sports:['Maths'],p_experience:3},t);console.log(k,'profile',r.status,short(r.body,80));
 r=await rpc('submit_provider_profile',{},t);console.log('submit',r.status,short(r.body,100));
 r=await rpc('ensure_coach_page_draft',{p_activity:'Maths',p_about:'Fictional maths tutor for testing the page',p_age_group:'8-12',p_area:'Test Area',p_price_note:'QA'},t);console.log('page',r.status,short(r.body,100));}

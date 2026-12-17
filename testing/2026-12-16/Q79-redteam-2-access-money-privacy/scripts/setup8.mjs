import {load,save,rpc,get,short} from './lib.mjs';
const s=load();
for(const k of ['ownerA','flagCoach']){const t=s[k].token;
 let r=await rpc('save_coach_page',{p_activity:'Maths',p_about:'Weekly maths classes for primary school',p_age_group:'8 to 12',p_area:'Test city',p_price_note:'Fictional price'},t);console.log(k,'save',r.status,short(r.body,120));
 r=await rpc('publish_coach_page',{},t);console.log('publish',r.status,short(r.body,300));
 const g=await get('coach_pages?select=token,slug,status,ref&user_id=eq.'+s[k].uid,t);console.log(short(g.body,300));
 s[k].page=g.body[0];}
save(s);

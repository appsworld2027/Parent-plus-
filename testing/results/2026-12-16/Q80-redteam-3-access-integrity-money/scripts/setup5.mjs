import {load,save,rpc,short} from './lib.mjs';
const s=load();
for(const k of ['ownerA','ownerB','flagCoach']){const t=s[k].token;
 let r=await rpc('ensure_coach_page_draft',{p_activity:'Maths',p_about:'Friendly maths tutor for school children, small groups',p_age_group:'8-12',p_area:'Test Area',p_price_note:'Fees on request'},t);console.log(k,'page',r.status,short(r.body,200));}

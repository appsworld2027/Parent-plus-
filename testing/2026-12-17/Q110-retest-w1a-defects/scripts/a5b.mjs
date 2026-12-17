import {load,save,rpc,short} from './lib.mjs';
const s=load();
for(const o of [s.ownera,s.ownerb]){
 const sv=await rpc('save_coach_page',{p_activity:'Maths',p_about:'Friendly maths tutor for school children in small groups with weekly feedback',p_age_group:'8 to 12 years',p_area:'Fictionalpura area',p_price_note:''},o.token);
 console.log('save',sv.status,short(sv.body,300));
 const p=await rpc('publish_coach_page',{},o.token);console.log(p.status,JSON.stringify(p.body).slice(0,700));
 o.pageToken=p.body?.token;o.pub=p.body?.status;}
save(s);

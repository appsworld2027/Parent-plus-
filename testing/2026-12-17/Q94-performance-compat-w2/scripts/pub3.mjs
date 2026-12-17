import {signin,rpc,short} from './q.mjs';
const j=(await signin('qa-q94-small@example.test')).token;
const base={p_activity:'Drawing and painting classes',p_about:'Friendly weekend art classes for young learners. Fictional QA page.',p_age_group:'6 to 12',p_area:'Koramangala, Bengaluru',p_price_note:'Monthly fee on request'};
for(const v of ['6-12','Ages 6 to 12','6 to 12 years','Children','6 to 12']){const r=await rpc('save_coach_page',{...base,p_age_group:v},j);console.log(JSON.stringify(v),r.status,short(r.body).slice(0,70));}

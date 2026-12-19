import {signin,rpc,short} from './q.mjs';
const j=(await signin('qa-q94-small@example.test')).token;
const base={p_activity:'Drawing and painting classes',p_about:'Friendly weekend art classes for young learners. Fictional QA page.',p_age_group:'6 to 12',p_area:'Koramangala, Bengaluru',p_price_note:'Monthly fee on request'};
for(const k of Object.keys(base)){const o={...base};o[k]='Hello';const r=await rpc('save_coach_page',o,j);console.log('replace',k,r.status,short(r.body).slice(0,90));}

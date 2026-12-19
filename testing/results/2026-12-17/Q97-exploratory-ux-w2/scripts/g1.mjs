import {rpc,load,signin,short,http} from './lib.mjs';
await signin('coach');const C=load().coach;const j=C.token;
const show=(n,r)=>console.log(n,r.status,short(r.body,300));
show('save',await rpc('save_coach_page',{p_activity:'Drawing and painting classes',p_about:'Friendly weekend art classes. Fictional QA page.',p_age_group:'6 to 12',p_area:'Koramangala, Bengaluru',p_price_note:'Monthly fee on request'},j));
show('v2',await rpc('save_coach_page_v2',{p:{slug:'qa97-art-studio',experience:'Five years teaching art.',qualifications:'Diploma in fine arts',philosophy:'Every child can draw.',teaching_modes:['offline'],programmes:[{name:'Sketching basics',outcomes:['Hold a pencil well']}],contact_channels:['whatsapp']}},j));
show('publish',await rpc('publish_coach_page',{},j));

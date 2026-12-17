import {signin,rpc,short} from './q.mjs';
const j=(await signin('qa-q94-small@example.test')).token;
const s=(n,r)=>console.log(n,r.status,short(r.body).slice(0,300));
s('save',await rpc('save_coach_page',{p_activity:'Drawing and painting classes',p_about:'Friendly weekend art classes for young learners. Fictional QA page.',p_age_group:'Young learners',p_area:'Koramangala, Bengaluru',p_price_note:'Monthly fee on request'},j));
s('v2',await rpc('save_coach_page_v2',{p:{slug:'qa94-art-studio',experience:'Five years teaching art.',qualifications:'Diploma in fine arts',philosophy:'Drawing builds patience.',teaching_modes:['offline','online'],programmes:[{name:'Sketching basics',outcomes:['Hold a pencil well','Sketch simple shapes']}],contact_channels:['whatsapp']}},j));
s('publish',await rpc('publish_coach_page',{},j));

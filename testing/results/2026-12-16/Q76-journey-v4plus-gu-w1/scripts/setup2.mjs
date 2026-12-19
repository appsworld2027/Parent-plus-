import {signIn,rpc,rest} from './lib.mjs';
const j=(await signIn('qa-q76-coach@example.test')).access_token;
const show=(n,r)=>console.log(n,r.status,JSON.stringify(r.json).slice(0,350));
show('savepage',await rpc('save_coach_page',{p_activity:'Drawing and painting classes',p_about:'Friendly weekend art classes for young learners. Fictional QA page.',p_age_group:'6 to 12',p_area:'Koramangala, Bengaluru',p_price_note:'Monthly fee on request'},j));
show('v2',await rpc('save_coach_page_v2',{p:{slug:'qa76-art-studio',experience:'Five years teaching art.',qualifications:'Diploma in fine arts',philosophy:'Every child can draw.',teaching_modes:['offline','online'],programmes:[{name:'Sketching basics',outcomes:['Hold a pencil well','Draw simple shapes']}],contact_channels:['whatsapp']}},j));
show('batch',await rest('batches',j,{method:'POST',headers:{'content-type':'application/json',Prefer:'return=representation'},body:JSON.stringify({})}));
show('publish',await rpc('publish_coach_page',{},j));

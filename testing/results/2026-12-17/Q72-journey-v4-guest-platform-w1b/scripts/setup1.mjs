import {signIn,rpc} from './lib.mjs';
const show=(n,r)=>console.log(n,r.status,JSON.stringify(r.json).slice(0,400));
for(const [e,name,act] of [['qa-q72-coach@example.test','Qa Seventytwo','Drawing and painting'],['qa-q72-coachb@example.test','Qa Bee Seventytwo','Chess']]){
 const s=await signIn(e);console.log(e,s.user?.id,!!s.access_token);const j=s.access_token;
 show('academy',await rpc('create_academy',{academy_name:'QA72 '+name,owner_name:name},j));
 show('profile',await rpc('save_provider_profile',{p_name:name,p_phone:'+910000000072',p_bio:'Fictional coach for QA',p_sports:[act],p_experience:3},j));
 show('savepage',await rpc('save_coach_page',{p_activity:act+' classes',p_about:'Friendly weekend classes for young learners. Fictional QA page.',p_age_group:'6 to 12',p_area:'Koramangala, Bengaluru',p_price_note:'Monthly fee on request'},j));
}
const j=(await signIn('qa-q72-coach@example.test')).access_token;
show('publish',await rpc('publish_coach_page',{},j));
show('mine',await rpc('get_my_coach_page',{},j));

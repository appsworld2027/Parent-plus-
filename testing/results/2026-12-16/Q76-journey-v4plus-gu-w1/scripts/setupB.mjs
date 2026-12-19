import {signIn,rpc} from './lib.mjs';
const s=await signIn('qa-q76-coachb@example.test');console.log(s.user.id);const j=s.access_token;
await rpc('create_academy',{academy_name:'QA76B',owner_name:'Qa Bee'},j);
console.log(JSON.stringify(await rpc('save_coach_page',{p_activity:'Chess',p_about:'<script>alert(1)</script> Chess lessons',p_age_group:'8 to 14',p_area:'Indiranagar',p_price_note:''},j)).slice(0,80));
const pub=await rpc('publish_coach_page',{},j);console.log('xss publish',pub.status,JSON.stringify(pub.json?.published),JSON.stringify(pub.json?.field_errors));

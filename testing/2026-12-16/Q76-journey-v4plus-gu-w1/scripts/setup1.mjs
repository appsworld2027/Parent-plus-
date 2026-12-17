import {signIn,rpc} from './lib.mjs';
const s=await signIn('qa-q76-coach@example.test'); console.log('coach uid',s.user?.id, !!s.access_token);
const j=s.access_token;
console.log('academy',JSON.stringify((await rpc('create_academy',{academy_name:'QA76 Studio',owner_name:'Qa Seventysix'},j))).slice(0,200));
console.log('profile',JSON.stringify(await rpc('save_provider_profile',{p_name:'Qa Seventysix',p_phone:'+910000000076',p_bio:'Fictional coach for QA',p_sports:['Drawing'],p_experience:3},j)).slice(0,300));
const g=await signIn('qa-q76-guest@example.test'); console.log('guest uid',g.user?.id);

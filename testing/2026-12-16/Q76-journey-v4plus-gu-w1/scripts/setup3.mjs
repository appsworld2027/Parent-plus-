import {signIn,rpc} from './lib.mjs';
const j=(await signIn('qa-q76-coach@example.test')).access_token;
console.log(JSON.stringify(await rpc('save_coach_faq',{p_answers:{fees:'Rs 500 per month for the Saturday Sketch Club.',bring:'A sketchbook and pencils.'}},j)).slice(0,200));
console.log(JSON.stringify(await rpc('publish_coach_faq',{},j)).slice(0,300));
console.log(JSON.stringify(await rpc('get_shared_coach_faq_by_ref',{p_ref:'qa76-art-studio'})).slice(0,300));

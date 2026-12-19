import {signin,rpc,req} from './lib.mjs';
const t=(await signin('qa-q81-ownera@example.test')).body.access_token;
const base='We teach drawing and colour to small groups with patient friendly feedback every week. ';
for(const [k,about,act] of [['aarav-only',base+'Aarav is a star.','Drawing'],['full',base+'Aarav QA is a star.','Drawing'],['activity','x'+base,'Aarav QA drawing']]){
 const s=await rpc('save_coach_page',{p_activity:act,p_about:about,p_age_group:'6 to 10 years',p_area:'Whitefield area',p_price_note:''},t);
 const pb=await rpc('publish_coach_page',{},t); console.log(k,s.status,pb.status,pb.body.status,JSON.stringify(pb.body.field_errors)); await rpc('unpublish_coach_page',{},t);}
const r=await rpc('coach_persona_save',{patch:{displayName:'Aarav QA'}},t); console.log('persona childname',r.status,JSON.stringify(r.body).slice(0,120));
await rpc('coach_persona_save',{patch:{displayName:'Coach Zed'}},t);

import {signin,rpc,row} from './lib.mjs'; import fs from 'fs';
const t=(await signin('qa-q81-ownera@example.test')).body.access_token;
const base='We teach drawing and colour to small groups with patient friendly feedback every week. ';
const out={};
for(const [k,txt] of Object.entries({childname:'Our star pupil Aarav QA loves it.',homoglyph:'Our star pupil Аarav loves it.',zwj:'Our star pupil Aa‍rav loves it.',control:'Our star pupil is happy.'})){
 const s=await rpc('save_coach_page',{p_activity:'Drawing',p_about:base+txt,p_age_group:'6 to 10 years',p_area:'Whitefield area',p_price_note:''},t);
 out[k]={save:s.status,msg:s.body?.message||''};}
fs.appendFileSync('evidence/60_unicode.log','learner-name-in-page (save status) '+JSON.stringify(out)+'\n');
const ok=out.childname.save===400&&out.homoglyph.save===400&&out.zwj.save===400&&out.control.save===200;
console.log(JSON.stringify(out));
const f='RESULTS.csv'; 
fs.appendFileSync('evidence/63.json',JSON.stringify({out,ok}));

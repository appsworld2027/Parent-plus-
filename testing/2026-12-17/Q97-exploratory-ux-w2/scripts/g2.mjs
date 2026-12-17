import {rpc,load,signin,short,get} from './lib.mjs';import * as H from './hl.mjs';
await signin('coach');const C=load().coach;const j=C.token;
const t=async(about)=>{const r=await rpc('save_coach_page',{p_activity:'Drawing and painting classes',p_about:about,p_age_group:'6 to 12',p_area:'Koramangala, Bengaluru',p_price_note:'Monthly fee on request'},j);console.log(JSON.stringify(about).slice(0,50),r.status,short(r.body,100));return r;};
const r1=await t('Friendly weekend art classes. Fictional QA page.');
const r2=await t('Friendly weekend art classes for young learners.');
const r3=await t('Our Ria style lessons');
const r4=await t('Dev and Kabir love it');
H.rec({persona:'Guest/Coach',plan_ref:'guest page / coach text guard',phase:'Public page text',row_id:'Q97-GUE-01',expected_before_run:'A coach page about text that contains ordinary words is saved; only text that names a child is refused, and the refusal tells the coach which word to change.',steps:'save_coach_page about with the token "QA" (first word of every child name in the academy), then clean text, then real first names',actual:`with "QA"=${r1.status} ${short(r1.body,60)} | clean=${r2.status} | "Ria"=${r3.status} ${short(r3.body,50)} | "Dev and Kabir"=${r4.status}`,status:(r1.status<300)?'PASS':'FAIL',severity_guess:'S4',evidence:'script output g2.mjs'});

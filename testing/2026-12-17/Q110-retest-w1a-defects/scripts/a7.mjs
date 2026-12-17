import {load,save,rpc,http,get,rec,short,KEY,URL_} from './lib.mjs';
import crypto from 'node:crypto';
const s=load();const A=s.ownera,B=s.ownerb;
const sub=(o={})=>rpc('submit_visitor_request_v2_by_ref',{p_ref:A.slug,batch_in:A.batch,kind_in:'trial',child_in:'Anaya Rao',age_in:9,parent_in:'Sunita',phone_in:'9811100001',note_in:'Q110 enquiry',...o});
// 6338 consent
const c1=await sub();const cons=await rpc('submit_visitor_request_v2_by_ref',{p_ref:A.slug,batch_in:A.batch,kind_in:'trial',child_in:'Anaya Rao',age_in:9,parent_in:'Sunita',phone_in:'9811100001',note_in:'x',consent_in:true});
const rows=await get('visitor_requests?select=*&order=created_at.desc&limit=1',A.token);
const cols=Object.keys(rows.body[0]||{});
console.log('submit',c1.status,short(c1.body),'withConsentParam',cons.status,short(cons.body,160),'cols',cols.join(','));
rec('QA-DEF-6338',cols.some(c=>/consent/i.test(c))||cons.status===200?'FIXED ON THIS BUILD':'STILL FAILS',`valid enquiry with no consent argument: HTTP ${c1.status} body ${short(c1.body)} (stored). Attempt to pass a consent argument: HTTP ${cons.status} ${short(cons.body,100)}. visitor_requests columns: ${cols.join(',')} (no consent column)`,{surface:'submit_visitor_request_v2_by_ref'});
// 6330
const res=[];for(let i=0;i<10;i++){const r=await sub({child_in:'Child'+String.fromCharCode(65+i)+' Rao',phone_in:'98111'+String(10000+i),parent_in:'Parent'+String.fromCharCode(65+i)});res.push(r.body);}
const legit=await sub({child_in:'Meera Iyer',phone_in:'9822200001',parent_in:'Lakshmi',note_in:'A real family asking'});
const open=(await get('visitor_requests?select=id',A.token)).body.length;
console.log(res,legit.body,open);
rec('QA-DEF-6330',legit.body===true?'FIXED ON THIS BUILD':'STILL FAILS',`11 scripted anon enquiries with distinct phones/names on one published ref: results ${JSON.stringify(res)}; open requests now ${open}; then a legitimate family enquiry returned ${JSON.stringify(legit.body)}${legit.body===true?'':' (refused; coach inbox is full of junk and a real family cannot ask)'}. No CAPTCHA/per-IP control observable at REST level`,{surface:'public enquiry form RPC'});
// 6321
const sv=await rpc('save_coach_page',{p_activity:'Chess',p_about:'<script>alert(1)</script> Chess lessons for children in small groups every week',p_age_group:'8 to 12 years',p_area:'Fictionalpura area',p_price_note:''},B.token);
const pub=await rpc('publish_coach_page',{},B.token);
const pg=await rpc('get_shared_coach_page',{p_token:B.pageToken},null);
console.log('save',sv.status,short(sv.body,100),'pub',pub.status,pub.body?.published,JSON.stringify(pub.body?.field_errors));
const stored=JSON.stringify(pg.body).includes('<script>');
rec('QA-DEF-6321',(pub.body?.field_errors&&Object.keys(pub.body.field_errors).length)||!stored?'FIXED ON THIS BUILD':'STILL FAILS',`save_coach_page about with <script> then publish: publish HTTP ${pub.status} published=${pub.body?.published} field_errors ${JSON.stringify(pub.body?.field_errors)}; public get_shared_coach_page contains '<script>': ${stored}. (React escapes it on render, so impact is stored markup only)`,{surface:'coach page validator'});

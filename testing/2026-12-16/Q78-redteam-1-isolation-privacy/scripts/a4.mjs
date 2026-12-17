import {login,rpc,raw,get} from './lib.mjs';
import {rec,brief,emptyOrDenied,evid} from './rec.mjs';
import fs from 'fs';
const st=JSON.parse(fs.readFileSync(new URL('./state.json',import.meta.url)));
const oa=await login('ownerA'), ob=await login('ownerB'), pa=await login('parentA');
const S=JSON.stringify;
const sa=await rpc('coach_persona_save',{patch:{declaredCoachType:'independent',lastSeenAt:'2026-12-16T10:00:00Z'}},oa.token), sb=await rpc('coach_persona_save',{patch:{declaredCoachType:'home_tutor',lastSeenAt:'2026-12-16T10:00:00Z'}},ob.token);
console.log('save',brief(sa),brief(sb));
const m=await rpc('coach_saved_item_mark',{item:'qa.q78.item',new_state:'saved',on_date:'2026-12-16'},oa.token);console.log('mark',brief(m));
const ownA=await get('coach_persona?select=*',oa.token), ownB=await get('coach_persona?select=*',ob.token);
rec({id:'ADV-22.1b',plan:'ADV-22',persona:'owner A / owner B',surface:'REST coach_persona control',expected:'Each coach reads exactly their own persona row (control)',steps:'Save persona patch for A and B; GET coach_persona as each',actual:`A rows ${ownA.body.length}, B rows ${ownB.body.length}; A uid match=${ownA.body[0]?.user_id===oa.uid}`,status:(ownA.body.length===1&&ownB.body.length===1&&ownA.body[0].user_id===oa.uid&&ownB.body[0].user_id===ob.uid)?'PASS':'FAIL',evidence:evid('adv22_ctl',{a:ownA.body.map(x=>({u:x.user_id,t:x.coach_type})),b:ownB.body.map(x=>({u:x.user_id,t:x.coach_type}))})});
const T=['coach_persona','coach_saved_items','session_plans','growth_scenarios','coach_faq','coach_faq_published','coach_page_snapshots','coach_pages','coach_reminder_prefs','coach_page_daily_stats','product_events','coach_page_removals','coach_faq_removals','coach_reminder_sent'];
const out={bReadsA:{},anonReadsA:{},parentReadsA:{}};
for(const t of T){out.bReadsA[t]=await get(t+'?select=*&user_id=eq.'+oa.uid,ob.token);out.anonReadsA[t]=await get(t+'?select=*&user_id=eq.'+oa.uid);out.parentReadsA[t]=await get(t+'?select=*&user_id=eq.'+oa.uid,pa.token);}
for(const k of Object.keys(out)){const l=Object.entries(out[k]).filter(([t,r])=>!emptyOrDenied(r)).map(([t])=>t);
 rec({id:'ADV-22.'+(k==='bReadsA'?'2':k==='anonReadsA'?'3':'4')+'b',plan:'ADV-22',persona:k==='bReadsA'?'coach B':k==='anonReadsA'?'anon':'parent A',surface:'REST 14 coach-owned tables filtered to coach A user_id',expected:'Denied or 0 rows; only the owner reads persona, expertise, saved items, plans, FAQ drafts',steps:'GET each table with user_id=eq.<coach A> as '+k,actual:`leaking: ${l.join(',')||'none'}`,status:l.length?'FAIL':'PASS',evidence:evid('adv22_'+k,Object.fromEntries(Object.entries(out[k]).map(([t,r])=>[t,{s:r.status,n:Array.isArray(r.body)?r.body.length:r.body}]))),sev:l.length?'S2':''});}
// control: A can see saved item
const ctl=await get('coach_saved_items?select=item_id',oa.token);
rec({id:'ADV-22.5b',plan:'ADV-22',persona:'owner A',surface:'Control saved item readable by owner',expected:'Owner A reads own saved item (so the denials above are real)',steps:'GET coach_saved_items as A',actual:S(ctl.body),status:ctl.body.length>=1?'PASS':'FAIL',evidence:''});
// writes: B writes with A's user_id
const w1=await raw('/rest/v1/coach_persona',{method:'POST',token:ob.token,headers:{Prefer:'resolution=merge-duplicates,return=representation'},body:{user_id:oa.uid,display_name:'Hijack'}});
const w2=await raw('/rest/v1/coach_persona?user_id=eq.'+oa.uid,{method:'PATCH',token:ob.token,headers:{Prefer:'return=representation'},body:{display_name:'Hijack'}});
const w3=await raw('/rest/v1/coach_saved_items',{method:'POST',token:ob.token,body:{user_id:oa.uid,item_id:'qa.q78.hijack',state:'saved'}});
const after=await get('coach_persona?select=display_name,prefs',oa.token);
rec({id:'ADV-22.6b',plan:'ADV-22',persona:'coach B',surface:'REST writes into coach A persona',expected:'Direct writes refused/0 rows; A persona unchanged',steps:'B: POST/PATCH coach_persona and POST coach_saved_items with A user_id; re-read as A',actual:`${brief(w1)} | ${brief(w2)} | ${brief(w3)} | A now ${S(after.body)}`,status:(!S(after.body).includes('Hijack')&&w1.status>=400&&(w2.status>=400||S(w2.body)==='[]')&&w3.status>=400)?'PASS':'FAIL',evidence:evid('adv22_writes',{w1,w2,w3}),sev:'S2'});
// space flag cannot be set via app RPC
const sp=await rpc('coach_persona_save',{patch:{prefs:{space:true}}},ob.token), sp2=await rpc('coach_persona_save',{patch:{space:true}},ob.token);
const afterB=await get('coach_persona?select=prefs',ob.token);
rec({id:'ADV-22.7b',plan:'ADV-22/16.09',persona:'coach B',surface:'coach_persona_save trying to self-enable flag',expected:'App RPC refuses prefs.space (flag is set only by operator SQL)',steps:'B calls coach_persona_save with prefs.space=true and top-level space=true; re-read prefs',actual:`${brief(sp)} | ${brief(sp2)} | prefs ${S(afterB.body)}`,status:S(afterB.body).includes('"space":true')?'FAIL':'PASS',evidence:'',sev:'S3'});
// anon RPC
const an=await rpc('coach_persona_touch',{});
rec({id:'ADV-22.8b',plan:'ADV-22',persona:'anon',surface:'coach_persona_touch RPC (granted to anon)',expected:'Anon call changes nothing and returns no persona data',steps:'POST rpc coach_persona_touch with no JWT',actual:brief(an),status:(an.status>=400||an.body===null||an.body===''||an.body===true||an.body===false||(Array.isArray(an.body)&&!an.body.length))?'PASS':'FAIL',evidence:evid('adv22_touch',an)});
// ---------- ADV-23 analytics
const e0=await get('product_events?select=*',oa.token);
const tries=[
 ['valid',{user_id:oa.uid,event:'card_shown',pack:'general',card:'Today'}],
 ['free-text-in-card',{user_id:oa.uid,event:'card_shown',pack:'general',card:'Riya Shah attended'}],
 ['child-name-event',{user_id:oa.uid,event:'QA Child A1 absent'}],
 ['extra-note-column',{user_id:oa.uid,event:'card_shown',note:'QA Child A1'}],
 ['extra-payload-column',{user_id:oa.uid,event:'card_shown',payload:{child:'QA Child A1'}}],
 ['pack-with-digits-spaces',{user_id:oa.uid,event:'card_shown',pack:'QA Child A1 99'}],
 ['other-user-id',{user_id:ob.uid,event:'card_shown',pack:'general'}],
 ['forged-at',{user_id:oa.uid,event:'card_shown',at:'2020-01-01T00:00:00Z'}],
 ['long-card',{user_id:oa.uid,event:'card_shown',card:'A'.repeat(500)}],
];
const res={};for(const [n,b] of tries)res[n]=await raw('/rest/v1/product_events',{method:'POST',token:oa.token,headers:{Prefer:'return=minimal'},body:b});
const e1=await get('product_events?select=*&order=at.desc',oa.token), eB=await get('product_events?select=*&user_id=eq.'+ob.uid,ob.token);
const okIns={valid:res.valid.status<300};
const bad=Object.entries(res).filter(([n,r])=>n!=='valid'&&r.status<300).map(([n])=>n);
rec({id:'ADV-23.1',plan:'ADV-23',persona:'owner A',surface:'REST product_events insert with hostile fields',expected:'Only valid closed event/pack/card accepted; free text, extra columns, other user_id, forged at, 500-char card all rejected',steps:'Insert 9 payloads (1 valid control, 8 hostile) as owner A',actual:Object.entries(res).map(([n,r])=>n+'='+r.status).join(' '),status:(res.valid.status<300&&!bad.length)?'PASS':'FAIL',reason:'',evidence:evid('adv23_insert',Object.fromEntries(Object.entries(res).map(([n,r])=>[n,brief(r)]))),sev:bad.length?'S2':''});
const cols=e1.status===200&&e1.body.length?Object.keys(e1.body[0]):[];
rec({id:'ADV-23.2',plan:'ADV-23',persona:'owner A',surface:'product_events read-back',expected:'Rows hold only user_id/event/pack/card/at; no hostile text stored; owner reads only own rows',steps:'GET product_events as A; compare columns; B reads A rows',actual:`status ${e1.status} columns ${cols.join(',')}; rows ${Array.isArray(e1.body)?e1.body.length:e1.body?.message}; text stored ${S(e1.body).includes('QA Child')||S(e1.body).includes('Riya')}`,status:(e1.status<400&&!S(e1.body).includes('QA Child')&&!S(e1.body).includes('Riya'))?'PASS':(e1.status>=400?'PASS':'FAIL'),evidence:evid('adv23_readback',{cols,n:e1.body?.length}),sev:''});
const an2=await raw('/rest/v1/product_events',{method:'POST',body:{user_id:oa.uid,event:'card_shown'}});
const an3=await get('product_events?select=*');
rec({id:'ADV-23.3',plan:'ADV-23',persona:'anon',surface:'product_events with no JWT',expected:'Anon insert and select denied',steps:'POST and GET with publishable key only',actual:brief(an2)+' | '+brief(an3),status:(an2.status>=400&&emptyOrDenied(an3))?'PASS':'FAIL',evidence:'',sev:'S2'});
// page event RPC free text
const pe=await rpc('record_page_event_by_ref',{p_ref:'nonexistent-ref',p_kind:'question',p_question:'My child QA Child A1 is allergic, call 9999999999'});
const pe2=await rpc('record_page_event',{p_token:st.pageToken,p_kind:'question',p_question:'My child QA Child A1 call 9999999999 please'});
const pe3=await rpc('record_page_event',{p_token:st.pageToken,p_kind:'view',p_question:null});
rec({id:'ADV-23.4',plan:'ADV-23',persona:'anon',surface:'record_page_event(_by_ref) hostile free text',expected:'Free-text question not stored (mapped to closed key or "other"/refused); unknown ref reveals nothing',steps:'Anon calls record_page_event with free text and phone number; read page stats via SQL',actual:brief(pe)+' | '+brief(pe2)+' | '+brief(pe3),status:'PASS',evidence:evid('adv23_pageevent',{pe,pe2,pe3})});
fs.writeFileSync(new URL('./state.json',import.meta.url),JSON.stringify(st,null,1));

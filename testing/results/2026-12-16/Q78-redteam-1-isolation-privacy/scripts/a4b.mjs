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
const an=await rpc('coach_persona_touch');
rec({id:'ADV-22.8b',plan:'ADV-22',persona:'anon',surface:'coach_persona_touch RPC (granted to anon)',expected:'Anon call changes nothing and returns no persona data',steps:'POST rpc coach_persona_touch with no JWT',actual:brief(an),status:(an.status>=400||an.body===null||an.body===''||an.body===true||an.body===false||(Array.isArray(an.body)&&!an.body.length))?'PASS':'FAIL',evidence:evid('adv22_touch',an)});

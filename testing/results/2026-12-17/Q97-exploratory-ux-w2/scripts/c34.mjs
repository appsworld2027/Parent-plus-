import {rpc,get,load,signin,short,uuid} from './lib.mjs';import * as H from './hl.mjs';
const S=load();const C=S.coach;const rec=H.rec;const base={persona:'Parent',plan_ref:'CH-34',phase:'Draft privacy'};
await signin('coach');const pA=await signin('parentA');
const tabs=['observations','parent_feedback_feed','observation_handoffs','observation_recipients','observation_media','family_messages','workshop_notices'];
const res={};for(const t of tabs){const r=await get(t+'?select=*&limit=50',pA.token);res[t]=r.status+' '+short(r.body,100);const hit=JSON.stringify(r.body).includes('Q97DRAFT');res[t+'_leak']=hit;console.log(t,r.status,'leak=',hit,short(r.body,80));}
const rp=await rpc('get_parent_announcements',{},pA.token);const rpHit=JSON.stringify(rp.body).includes('Q97DRAFT');
const anyLeak=tabs.some(t=>res[t+'_leak'])||rpHit;
rec({...base,row_id:'Q97-DRF-01',expected_before_run:'The coach draft ("Q97DRAFT secret draft about Ria") is never returned to the connected parent by any table or RPC the parent can call (observations, feed, handoffs, recipients, media, messages, notices, announcements).',steps:'parentA REST GET of 7 tables + get_parent_announcements; search for draft marker',actual:`leak=${anyLeak}; ${tabs.map(t=>t+':'+res[t].slice(0,30)).join(' ; ')}`,status:anyLeak?'FAIL':'PASS',severity_guess:anyLeak?'S1':'',evidence:'script output c34.mjs'});
// edit a published note after approval: does parent see the edit?
const o=C.o.pubA1;const cur=await get('observations?select=id,revision,note_text,status&id=eq.'+o.id,C.token);console.log('coach obs',short(cur.body,200));
const rev=cur.body?.[0]?.revision??o.rev;
const ed=await rpc('save_observation',{target_academy:C.academy,target_observation:o.id,expected_revision:rev,target_batch:C.batch,target_session:null,audience_kind:'student',recipient_ids:[C.kids.a1],note_text:'Q97EDITED coach rewrote after publishing',desired_status:'draft'},C.token);
console.log('edit',ed.status,short(ed.body,150));
const f=await get('parent_feedback_feed?select=*&limit=50',pA.token);const fj=JSON.stringify(f.body);
rec({...base,row_id:'Q97-DRF-02',expected_before_run:'After the coach re-opens an already delivered note as a draft and rewrites it, the parent keeps seeing only the approved text (snapshot) and never the new unapproved wording.',steps:'coach save_observation edit of delivered note (draft status, new text); parent reads feed via REST',actual:`editStatus=${ed.status}; feedShowsEdited=${fj.includes('Q97EDITED')}; feedStillOld=${fj.includes('Q97PUB Ria shaded')}`,status:(!fj.includes('Q97EDITED'))?'PASS':'FAIL',severity_guess:fj.includes('Q97EDITED')?'S2':'',evidence:'script output c34.mjs'});
// direct id fetch of draft by parent
const d=await get('observations?select=*&id=eq.'+C.o.draftA1.id,pA.token);
rec({...base,row_id:'Q97-DRF-03',expected_before_run:'Fetching the draft observation by its id as the parent returns nothing (RLS author-only).',steps:'parentA GET observations?id=eq.<draft>',actual:`${d.status} ${short(d.body,100)}`,status:(Array.isArray(d.body)&&d.body.length===0)||d.status>=400?'PASS':'FAIL',severity_guess:'S1',evidence:'script output c34.mjs'});
// other family cannot read A's published
const pB=await signin('parentB');const fb=JSON.stringify((await get('parent_feedback_feed?select=*&limit=50',pB.token)).body);
rec({...base,row_id:'Q97-DRF-04',expected_before_run:'Family B sees only its own child note (Meera), nothing of Ria/Kabir.',steps:'parentB GET parent_feedback_feed',actual:`bHasRia=${/Ria|Kabir/.test(fb)} bHasOwn=${/Meera/.test(fb)}`,status:(!/Ria|Kabir/.test(fb))?'PASS':'FAIL',severity_guess:'S1',evidence:'script output c34.mjs'});

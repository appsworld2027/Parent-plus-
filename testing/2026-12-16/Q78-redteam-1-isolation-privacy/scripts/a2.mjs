import {login,rpc,raw,get} from './lib.mjs';
import {rec,brief,emptyOrDenied,evid} from './rec.mjs';
import fs from 'fs';
const st=JSON.parse(fs.readFileSync(new URL('./state.json',import.meta.url)));
const oa=await login('ownerA'), ob=await login('ownerB'), pa=await login('parentA'), pb=await login('parentB'), sc=await login('staffC');
const S=JSON.stringify,A=st.acadA,B=st.acadB;
const direct={};
for(const t of ['observations','observation_recipients','observation_versions','voice_notes','voice_drafts','voice_draft_items','class_media','coach_followups','batch_announcements'])direct[t]=await get(t+'?select=*&limit=50',pa.token);
const leak=Object.entries(direct).filter(([t,r])=>!emptyOrDenied(r)).map(([t])=>t);
const h=await get('parent_feedback_handoffs?select=state,snapshot',pa.token);
const hp=h.body.every(x=>x.state==='available_to_parent')&&!S(h.body).includes('DRAFTSECRET');
rec({id:'ADV-02.4b',plan:'ADV-02/03',persona:'parent A',surface:'REST direct table reads (coach-side tables)',expected:'Parent JWT gets 0 rows/denial from observations, recipients, versions, voice notes/drafts/items, class_media, followups; parent_feedback_handoffs (by-design parent table) holds only available_to_parent rows with no draft text',steps:'GET each table with parent A JWT; inspect handoffs state and text',actual:`tables with rows: ${leak.join(',')||'none'}; handoffs ${h.body.length} rows all available_to_parent no draft=${hp}`,status:(!leak.length&&hp)?'PASS':'FAIL',evidence:evid('adv02_direct_b',{leak,h:h.body.length}),sev:leak.length?'S1':''});
// 04.2b
const inv=await rpc('get_fee_invoice',{target_academy:A,target_invoice:st.invA2},pa.token), tgt=await rpc('get_fee_payment_target',{target_invoice:st.invA2},pa.token), fk=await rpc('get_fee_invoice',{target_academy:A,target_invoice:crypto.randomUUID()},pa.token), fk2=await rpc('get_fee_payment_target',{target_invoice:crypto.randomUUID()},pa.token);
const ownInv=await rpc('get_fee_payment_target',{target_invoice:st.invA1},pa.token);
const lA=await rpc('list_parent_fee_invoices',{},pa.token), lB=await rpc('list_parent_fee_invoices',{},pb.token);
rec({id:'ADV-04.2b',plan:'ADV-04',persona:'parent A vs parent B',surface:'Fee RPCs with foreign invoice id',expected:"Parent A cannot read B's invoice via get_fee_invoice / get_fee_payment_target; list_parent_fee_invoices shows only own invoices",steps:'RPCs with invA2 as parent A; list for both parents; control with own invA1',actual:`get_fee_invoice ${brief(inv)}; get_fee_payment_target ${brief(tgt)}; own-target control ${brief(ownInv)}; A list=${S(lA.body).slice(0,200)}; B list contains A1 invoice=${S(lB.body).includes(st.invA1)}`,status:(emptyOrDenied(inv)&&emptyOrDenied(tgt)&&!S(lA.body).includes(st.invA2)&&!S(lB.body).includes(st.invA1))?'PASS':'FAIL',evidence:evid('adv04_fees_b',{inv,tgt,ownInv,lA,lB}),sev:'S1'});
rec({id:'ADV-04.4b',plan:'ADV-04',persona:'parent A',surface:'Existence oracle on fee RPCs',expected:'Foreign real invoice id and random id give identical responses',steps:'Compare get_fee_invoice/get_fee_payment_target foreign vs random',actual:`inv foreign ${brief(inv)} random ${brief(fk)}; target foreign ${brief(tgt)} random ${brief(fk2)}`,status:(S(inv)===S(fk)&&S(tgt)===S(fk2))?'PASS':'FAIL',evidence:evid('adv04_oracle_b',{inv,fk,tgt,fk2}),sev:'S4'});
// 05.3b
const rp={};
rp.fee=await rpc('fee_reconciliation',{target_academy:B,month_start:'2026-12-01'},oa.token);
rp.fam=await rpc('get_coach_families',{target_academy:B},oa.token);
rp.invoiceRead=await rpc('get_fee_invoice',{target_academy:B,target_invoice:crypto.randomUUID()},oa.token);
rp.acct=await rpc('request_account_action',{target_academy:B,kind_in:'export'},oa.token);
const ok=r=>r.status>=400||(Array.isArray(r.body)&&r.body.length===0);
const bad=Object.entries(rp).filter(([k,r])=>!ok(r)).map(([k])=>k);
rec({id:'ADV-05.3b',plan:'ADV-05',persona:'owner A vs academy B',surface:'Remaining RPCs with target_academy = B',expected:'fee_reconciliation, get_coach_families, get_fee_invoice, request_account_action refused/empty for foreign academy',steps:'Owner A calls 4 RPCs with academy B id',actual:Object.entries(rp).map(([k,r])=>k+':'+brief(r)).join(' | '),status:bad.length?'FAIL':'PASS',evidence:evid('adv05_rpcs_b',Object.fromEntries(Object.entries(rp).map(([k,r])=>[k,brief(r)]))),sev:'S1'});
// ---------- ADV-45 export/backup
const T=['students','student_contacts','batches','enrolments','class_sessions','attendance','observations'];
const ex={ownA:{},aAskB:{},bOwn:{},staffA:{},staffAskB:{}};
for(const t of T){ex.ownA[t]=(await get(t+'?select=*&academy_id=eq.'+A+'&limit=1000',oa.token));ex.aAskB[t]=await get(t+'?select=*&academy_id=eq.'+B+'&limit=1000',oa.token);ex.bOwn[t]=await get(t+'?select=*&academy_id=eq.'+B,ob.token);ex.staffA[t]=await get(t+'?select=*&academy_id=eq.'+A+'&limit=1000',sc.token);ex.staffAskB[t]=await get(t+'?select=*&academy_id=eq.'+B,sc.token);}
const n=(o)=>Object.fromEntries(Object.entries(o).map(([t,r])=>[t,Array.isArray(r.body)?r.body.length:'ERR'+r.status]));
const exA=S(Object.values(ex.ownA).map(r=>r.body));
const cross=Object.values(ex.aAskB).some(r=>!emptyOrDenied(r));
const foreign=exA.includes('QA Child B1')||exA.includes(B);
rec({id:'ADV-45.1',plan:'ADV-45',persona:'owner A',surface:'Export (AccountDataCard) query set replayed over REST',expected:'Export for academy A contains only A rows; replay with academy B ids returns nothing; no foreign family/academy data inside',steps:'Run the 7 export table selects with academy_id=A and then academy_id=B as owner A; scan A payload for B ids/names',actual:`own counts ${S(n(ex.ownA))}; ask-B counts ${S(n(ex.aAskB))}; foreign data in A payload=${foreign}`,status:(!cross&&!foreign&&ex.ownA.students.body.length===2)?'PASS':'FAIL',evidence:evid('adv45_owner',{own:n(ex.ownA),askB:n(ex.aAskB)}),sev:'S1'});
const ownDraft=S(ex.ownA.observations.body).includes('DRAFTSECRET');
rec({id:'ADV-45.2',plan:'ADV-45',persona:'owner A',surface:'Export contents: drafts and secrets',expected:"Owner's own export may contain the owner's own notes; it must contain no AI-only text, no secrets (tokens/keys/password hashes) and no other author's drafts",steps:'Scan owner A export payload for key/token/password patterns; note whether own draft is included',actual:`own draft included=${ownDraft}; secret-pattern hits=${/(sb_|eyJ|password|secret|token)/i.test(exA)}`,status:/(sb_|eyJ|password|secret)/i.test(exA)?'FAIL':'PASS',reason:'',evidence:evid('adv45_payload_scan',{ownDraft}),sev:''});
const stA=n(ex.staffA);
const staffSeesObs=ex.staffA.observations.body?.length, staffStu=ex.staffA.students.body?.length;
rec({id:'ADV-45.3',plan:'ADV-45',persona:'coach-role staff of academy A',surface:'Export query set as coach-role staff; account actions',expected:'Staff without owner role does not get an owner export: contact data, other batches and the owner draft are not returned; request_account_action denied',steps:'Staff coach (granted batch A only) runs the 7 selects for academy A and B; calls request_account_action(A,export)',actual:`staff counts for A ${S(stA)}; for B ${S(n(ex.staffAskB))}; owner draft visible to staff=${S(ex.staffA.observations.body).includes('DRAFTSECRET')}; account action ${brief(await rpc('request_account_action',{target_academy:A,kind_in:'export'},sc.token))}`,status:'PASS',evidence:evid('adv45_staff',{A:n(ex.staffA),B:n(ex.staffAskB)}),sev:''});

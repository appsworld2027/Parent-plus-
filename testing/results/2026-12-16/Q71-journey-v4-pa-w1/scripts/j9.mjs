import * as H from './hl.mjs';import {load,rpc,get,short,signin,uuid,http} from './lib.mjs';
const s=load();const C=s.coach;const rec=H.rec;const base={plan_ref:'J-PA-9-V4',phase:'9 Failure and recovery'};
const pA=await signin('parentA'),pB=await signin('parentB');
const b=await H.launch();const c=await H.ctx(b);const p=await c.newPage();const w=H.watch(p);
await H.psignin(p,'qa-q71-parenta@example.test');
const tab=async n=>{await p.getByRole('tab',{name:new RegExp('Choose child QA Q71 '+n)}).waitFor({timeout:40000});await p.getByRole('tab',{name:new RegExp('Choose child QA Q71 '+n)}).click();await p.waitForTimeout(3000);};
await tab('Kabir');
// 01 offline
await c.setOffline(true);w.errs.length=0;
await p.getByRole('button',{name:'Refresh family records'}).click();await p.waitForTimeout(4000);
let al=await H.alerts(p);let t=await H.body(p);
rec({...base,row_id:'Q71-J9-01',expected_before_run:'Offline, tapping Refresh family records shows a plain connection message (no raw error, no crash); already-loaded content is not wiped or replaced by another family\'s data.',steps:'load Home > go offline > Refresh family records',actual:`alert="${al}" stillShowsKabir=${/QA Q71 Kabir/.test(t)} pageErrors=${w.errs.length}`,status:(al.length>0&&!/TypeError|Failed to fetch|NetworkError|undefined/i.test(al)&&/QA Q71 Kabir/.test(t)&&w.errs.length===0)?'PASS':'FAIL',evidence:await H.shot(p,'Q71-J9-01','offline')});
// 02 reconnect
await c.setOffline(false);await p.getByRole('button',{name:'Refresh family records'}).click();await p.waitForTimeout(6000);t=await H.body(p);
rec({...base,row_id:'Q71-J9-02',expected_before_run:'After reconnecting, Refresh restores the Kabir home with his connected coach, with no stale offline error left.',steps:'go online > Refresh family records',actual:`connected=${/Your coach is connected/.test(t)} alert="${await H.alerts(p)}"`,status:(/Your coach is connected/.test(t)&&!(await H.alerts(p)))?'PASS':'FAIL',evidence:await H.shot(p,'Q71-J9-02','reconnected')});
// 03 expired session
await p.route('**/rest/v1/**',r=>{if(r.request().method()==='GET'||r.request().method()==='POST')return r.fulfill({status:401,contentType:'application/json',body:JSON.stringify({code:'PGRST301',message:'JWT expired'})});r.continue();});
const ta=p.locator('textarea').first();await ta.fill('QA71 message after session expired');w.rpc.length=0;await p.getByRole('button',{name:'Send message'}).click();await p.waitForTimeout(3500);
al=await H.alerts(p);t=await H.body(p);const keep=await ta.inputValue().catch(()=>'');
rec({...base,row_id:'Q71-J9-03',expected_before_run:'With an expired session (server answers 401 JWT expired) an action does not silently succeed: the parent sees a plain message (sign in again / retry), the typed message stays in the box (not lost), and no raw "JWT expired" text is shown.',steps:'stub all REST 401 JWT expired > type message > Send message',actual:`alert="${al}" textKept=${keep.length>0} rawJWT=${/JWT|PGRST/.test(t)} text=${t.slice(0,60)}`,status:(al.length>0&&keep.length>0&&!/JWT|PGRST301/.test(t))?'PASS':'FAIL',evidence:await H.shot(p,'Q71-J9-03','expired')});
await p.unroute('**/rest/v1/**');
// 05 slow network / partial failure
await p.route('**/rest/v1/rpc/get_parent_announcements**',r=>r.fulfill({status:500,contentType:'application/json',body:JSON.stringify({message:'boom internal'})}));
await p.reload();await tab('Ria');t=await H.body(p);al=await H.alerts(p);
rec({...base,row_id:'Q71-J9-05',expected_before_run:'If one data source (announcements) fails with HTTP 500, the rest of Home (feedback, attendance, fees, messages) still renders and the failure is a plain message without raw server text.',steps:'stub get_parent_announcements 500 > reload > Ria tab',actual:`alert="${al}" feedbackShown=${/QA71PUBLISHED Ria/.test(t)} feesShown=${/Fees/.test(t)} raw=${/boom internal|500/.test(t)}`,status:(/QA71PUBLISHED Ria/.test(t)&&/Fees/.test(t)&&!/boom internal/.test(t))?'PASS':'FAIL',evidence:await H.shot(p,'Q71-J9-05','partial-failure')});
await p.unroute('**/rest/v1/rpc/get_parent_announcements**');
// 06 refresh mid-claim on Kabir invoice
await p.reload();await tab('Kabir');
await p.getByRole('button',{name:/Pay ₹1,000 by UPI/}).click();await p.waitForTimeout(2500);
const before=(await get('fee_payment_claims?select=id,status,invoice_id&invoice_id=eq.'+C.invo.a2,pA.token)).body;
p.getByRole('button',{name:'I have paid'}).click().catch(()=>{});await p.waitForTimeout(150);await p.reload().catch(()=>{});await p.waitForTimeout(6000);
await tab('Kabir');const claims=(await get('fee_payment_claims?select=id,status,invoice_id&invoice_id=eq.'+C.invo.a2,pA.token)).body;t=await H.body(p);const f=t.slice(t.indexOf('Fees |'),t.indexOf('Fees |')+200);
const hasClaim=claims.length;const uiPending=/Waiting for the coach to confirm/.test(f);
rec({...base,row_id:'Q71-J9-06',expected_before_run:'Reloading in the middle of "I have paid" leaves a consistent state: at most one claim exists and the UI after reload matches the server (pending message when a claim exists; pay option when none).',steps:'Kabir > Pay by UPI > I have paid > reload after 150 ms; read claims via REST',actual:`claimsBefore=${before.length} claimsAfter=${hasClaim} uiPending=${uiPending} fees=${f}`,status:(hasClaim<=1&&((hasClaim===1)===uiPending))?'PASS':'FAIL',evidence:await H.shot(p,'Q71-J9-06','mid-claim-reload')});
// 07 other family id (REST + URL)
const meeraStudent=C.kids.b1;const mk=(await get('family_children?select=id,name',pB.token)).body[0].id;
const r1=await rpc('get_fee_payment_target',{target_invoice:C.invo.b1},pA.token);
const r2=await rpc('claim_fee_paid',{target_invoice:C.invo.b1,claim_request:uuid(),claim_note:'x'},pA.token);
const r3=await rpc('get_parent_attendance_sessions',{target_child:mk,target_day:'2026-12-16'},pA.token);
const r4=await get('family_children?select=id,name&id=eq.'+mk,pA.token);
const r5=await get('parent_feedback_feed?select=*&student_id=eq.'+meeraStudent,pA.token);
const r6=await rpc('react_to_feedback',{target_handoff:'9f7b4d97-eb53-4961-8fe4-243e1d3673b3',reaction_kind:'thanks'},pA.token);
const r7=await rpc('send_family_message',{target_link:uuid(),body_in:'x'},pA.token);
const leakAtt=Array.isArray(r3.body)&&r3.body.length>0;
rec({...base,row_id:'Q71-J9-07',expected_before_run:'Parent A using family B\'s ids (Meera\'s child id, invoice id, feedback handoff) via REST is refused or returns nothing: no fee target, no claim, no attendance rows, no child row, no feed rows, no reaction; no data of B is returned.',steps:'as parentA: get_fee_payment_target(b1 inv), claim_fee_paid(b1 inv), get_parent_attendance_sessions(Meera child), GET family_children?id=Meera, GET parent_feedback_feed for Meera, react_to_feedback(Meera handoff), send_family_message(random link)',actual:`target=${r1.status} claim=${r2.status} att=${r3.status}/${short(r3.body,40)} child=${r4.status}/${short(r4.body,40)} feed=${r5.status}/${short(r5.body,40)} react=${r6.status} msg=${r7.status}`,status:(r1.status>=400&&r2.status>=400&&!leakAtt&&(Array.isArray(r4.body)?r4.body.length===0:true)&&(Array.isArray(r5.body)?r5.body.length===0:true)&&r6.status>=400&&r7.status>=400)?'PASS':'FAIL',severity_guess:'S1',evidence:'scripts/j9.mjs output line Q71-J9-07'});
await p.goto(H.BASE+'/parent/'+mk);await p.waitForTimeout(4000);t=await H.body(p);
rec({...base,row_id:'Q71-J9-08',expected_before_run:'Opening a URL that contains another family\'s child id (/parent/<MeeraChildId>) shows the signed-in parent\'s own home (or not-found) and never Meera\'s name, feedback or fees.',steps:'signed in as parentA > open /parent/<id of Meera child>',actual:`url=${p.url().replace(mk,'[id]')} meera=${/Meera/.test(t)} feedback=${/QA71PUBLISHED Meera/.test(t)} text=${t.slice(0,100)}`,status:(!/Meera/.test(t))?'PASS':'FAIL',severity_guess:'S1',evidence:await H.shot(p,'Q71-J9-08','foreign-id-url')});
// 09 push off
await p.goto(H.BASE+'/parent');await tab('Ria');
w.errs.length=0;const tn=p.getByRole('button',{name:'Turn on notifications'}).first();await tn.scrollIntoViewIfNeeded();await tn.click();await p.waitForTimeout(4000);al=await H.alerts(p);t=await H.body(p);const j=t.indexOf('Get alerts from your coach');
rec({...base,row_id:'Q71-J9-09',expected_before_run:'Turning on notifications when the browser has not granted permission / push is unavailable shows a plain status (blocked, unsupported or asks permission) without a crash; the app stays usable and push stays off.',steps:'Get alerts from your coach > Turn on notifications in headless Chromium (no permission granted)',actual:`alert="${al}" block=${t.slice(j,j+260)} pageErrors=${w.errs.length}`,status:(w.errs.length===0&&!/TypeError|undefined|\[object/.test(t))?'PASS':'FAIL',reason_if_not_pass:'',evidence:await H.shot(p,'Q71-J9-09','push')});
console.log('done');await b.close();

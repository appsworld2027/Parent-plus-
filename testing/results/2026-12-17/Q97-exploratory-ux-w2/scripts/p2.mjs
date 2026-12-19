import * as H from './hl.mjs';import {load,rpc,get,short,signin} from './lib.mjs';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));const rec=H.rec;
const base={plan_ref:'exploratory parent Home',phase:'Parent Home UX'};
const b=await H.launch();let c=await H.ctx(b);let p=await c.newPage();const w=H.watch(p);
for(let k=0;k<3;k++){await H.psignin(p,'qa-q97-parenta@example.test');const r=await H.ready(p);if(r.ok)break;await sleep(15000);}
const T=async()=>H.body(p);
let t=await T();
// UX-01 today's class cards
const cards=(t.match(/QA Q97 Drawing Batch \| (Tell your coach in one tap|[A-Za-z ]+· sent to coach)/g)||[]).length;
const hasTime=/Today’s class \| QA Q97 Drawing Batch \| [^|]*\d{1,2}:\d{2}/.test(t);
rec({...base,row_id:'Q97-UX-01',expected_before_run:'Today\'s class shows one card per class with its start time so a parent can tell the 10:00 class from the 23:30 class before tapping Running late / Missing today.',steps:'open Home with two sessions today (10:00 held, 23:30 upcoming)',actual:`cards=${cards} timeShownOnCard=${hasTime} text=${t.slice(t.indexOf('Today’s class'),t.indexOf('Today’s class')+330)}`,status:(cards===2&&!hasTime)?'FAIL':'PASS',severity_guess:'S3',evidence:await H.shot(p,'Q97-UX-01','todays-class')});
// UX-02 schedule tab
await p.getByRole('button',{name:'Schedule',exact:true}).or(p.getByRole('tab',{name:'Schedule',exact:true})).first().click().catch(()=>{});await p.waitForTimeout(1200);t=await T();
rec({...base,row_id:'Q97-UX-02',expected_before_run:'The Schedule tab in From coaches lists the child\'s upcoming classes (this child has sessions today and tomorrow).',steps:'Home > From coaches > Schedule',actual:`${t.slice(t.indexOf('Updates | Schedule'),t.indexOf('Updates | Schedule')+170)}; sessionsExist=true (2 today, 1 tomorrow, set up by coach RPC)`,status:/No classes scheduled yet/.test(t)?'FAIL':'PASS',severity_guess:'S3',evidence:await H.shot(p,'Q97-UX-02','schedule-tab')});
await p.getByRole('button',{name:'Updates',exact:true}).or(p.getByRole('tab',{name:'Updates',exact:true})).first().click().catch(()=>{});await p.waitForTimeout(800);t=await T();
// UX-03 count banner vs list
const banner=(t.match(/(\d+) new updates? from your coach/)||[])[1];const listed=(t.match(/(\d+) updates? from your coaches/)||[])[1];
rec({...base,row_id:'Q97-UX-03',expected_before_run:'The "N new updates" banner and the "N updates from your coaches" list count agree, or the banner says which kinds (feedback, notice, message) it counts.',steps:'compare banner with list count on Home',actual:`banner=${banner} list=${listed}`,status:(banner&&listed&&banner!==listed)?'FAIL':'PASS',severity_guess:'S4',evidence:'evidence/Q97-UX-01--todays-class.png'});
// UX-05 date format
rec({...base,row_id:'Q97-UX-05',expected_before_run:'Dates on feedback and notices use the same friendly format as the rest of the screen (e.g. "Thu, 17 Dec"), not raw ISO.',steps:'read feedback card and notice dates',actual:`reviewedFmt=${(t.match(/Reviewed [^|]*/)||[''])[0]} noticeFmt=${(t.match(/\| (2026-\d\d-\d\d) \|/)||[''])[0]} attendanceFmt=${(t.match(/Thu, 17 Dec · 10:00/)||[''])[0]}`,status:/Reviewed \d{4}-\d\d-\d\d/.test(t)?'FAIL':'PASS',severity_guess:'S4',evidence:'evidence/Q97-UX-01--todays-class.png'});
// UX-06 announcement position
const iN=t.indexOf('From your coach |'),iF=t.indexOf('Fees |'),iM=t.indexOf('Messages with');
rec({...base,row_id:'Q97-UX-06',expected_before_run:'A coach notice for the class (counted in the new-updates banner) is findable in the Updates list or directly under the banner, not only at the very bottom of Home.',steps:'locate the notice text position relative to Fees and Messages',actual:`notice@${iN} fees@${iF} messages@${iM} totalLen=${t.length}; Updates tab lists feedback only`,status:(iN>iM&&iM>iF)?'FAIL':'PASS',severity_guess:'S4',evidence:'evidence/Q97-UX-01--todays-class.png'});
// UX-04 mark as read persistence
w.rpc.length=0;await p.getByRole('button',{name:'Mark as read'}).click().catch(()=>{});await p.waitForTimeout(1500);t=await T();const goneNow=!/new updates? from your coach/.test(t);
await p.reload();await H.ready(p);t=await T();const goneReload=!/new updates? from your coach/.test(t);
rec({...base,row_id:'Q97-UX-04',expected_before_run:'Mark as read hides the banner at once and stays hidden after reload (until something new arrives).',steps:'Mark as read > reload',actual:`goneNow=${goneNow} goneAfterReload=${goneReload}`,status:(goneNow&&goneReload)?'PASS':'FAIL',severity_guess:'S4',evidence:await H.shot(p,'Q97-UX-04','after-read')});
// new coach message -> cue?
const C=load().coach;const rr=await rpc('send_family_message',{target_link:'b79395d6-ebc7-44fb-a609-9db9bfbbff77',body_in:'Q97 second coach message after read'},C.token);
await p.reload();await H.ready(p);t=await T();const cue=/new (updates?|messages?)/i.test(t.slice(0,600));
rec({...base,row_id:'Q97-UX-07',expected_before_run:'When the coach sends a new message, the parent\'s Home top shows a new-message cue (banner or badge) after the next open.',steps:'coach send_family_message after Mark as read; parent reload',actual:`coachSend=${rr.status} cueAtTop=${cue} top=${t.slice(60,330)}`,status:cue?'PASS':'FAIL',severity_guess:'S3',evidence:await H.shot(p,'Q97-UX-07','new-msg-cue')});
// UX-08 Coach space
const cs=p.getByRole('link',{name:'Open Coach space'});const before=p.url();await cs.click().catch(()=>{});await p.waitForTimeout(3500);t=await T();
rec({...base,row_id:'Q97-UX-08',expected_before_run:'A parent-only account that taps "Coach space" lands on something safe and understandable (coach sign-up/explanation) and can get back to Parent space; no coach data is shown.',steps:'tap Coach space on Parent Home',actual:`url=${p.url().replace(H.BASE,'')} text=${t.slice(0,300)}`,status:/QA Q97|Ria/.test(t)&&/Coach/.test(t.slice(0,200))?'FAIL':'PASS',evidence:await H.shot(p,'Q97-UX-08','coach-space')});
// UX-09 Block conversation
await p.goto(H.BASE+'/parent');await H.ready(p);
const bl=p.getByRole('button',{name:'Block conversation'});await bl.scrollIntoViewIfNeeded();w.rpc.length=0;await bl.click();await p.waitForTimeout(2500);t=await T();
const blockedCall=w.rpc.filter(x=>/block_family_thread/.test(x));const dlg=/Are you sure|confirm|Block this|Cancel/i.test(t.slice(t.indexOf('Messages with')-100,t.indexOf('Messages with')+900));
rec({...base,row_id:'Q97-UX-09',expected_before_run:'Block conversation asks for confirmation (it silences the coach) and explains what happens and how to undo, before any call is made.',steps:'tap Block conversation once',actual:`rpc=${blockedCall.join(';')} confirmationShown=${dlg} text=${t.slice(t.indexOf('Messages with'),t.indexOf('Messages with')+450)}`,status:(blockedCall.length&&!dlg)?'FAIL':'PASS',severity_guess:'S3',evidence:await H.shot(p,'Q97-UX-09','block')});
const ub=p.getByRole('button',{name:/Unblock/});if(await ub.count()){await ub.first().click();await p.waitForTimeout(2000);}
console.log(w.errs,w.bad);await b.close();

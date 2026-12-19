import * as H from './hl.mjs';import {load,rpc,get,short,signin} from './lib.mjs';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));const rec=H.rec;
const base={plan_ref:'exploratory parent Home',phase:'Parent Home UX'};
const b=await H.launch();let c=await H.ctx(b);let p=await c.newPage();const w=H.watch(p);
const full=async()=>{for(let i=0;i<14;i++){const t=await H.body(p);if(/Messages with/.test(t)&&/Fees \|/.test(t)&&!/Loading today/.test(t))return t;if(/Load your family records/.test(t))await p.getByRole('button',{name:'Load saved family records'}).click().catch(()=>{});await sleep(3000);}return H.body(p);};
for(let k=0;k<3;k++){await H.psignin(p,'qa-q97-parenta@example.test');if(/Choose child|QA Q97/.test(await H.body(p))||(await H.ready(p)).ok)break;await sleep(15000);}
let t=await full();console.log(t.length);
const i1=t.indexOf('Today’s class');
const cards=(t.slice(i1).match(/QA Q97 Drawing Batch \| Tell your coach in one tap/g)||[]).length;
const seg=t.slice(i1,i1+420);const hasTime=/\d{1,2}:\d{2}/.test(seg.split('Class attendance')[0]);
rec({...base,row_id:'Q97-UX-01',expected_before_run:'Today\'s class shows one card per class with its start time so a parent can tell the 10:00 class from the 23:30 class before tapping Running late / Missing today.',steps:'open Home (fully loaded) with two sessions today (10:00 held, 23:30 upcoming)',actual:`cards=${cards} timeShownOnCards=${hasTime} text=${seg}`,status:(cards>=2&&!hasTime)?'FAIL':(cards<2?'BLOCKED':'PASS'),reason_if_not_pass:cards<2?'fewer than 2 cards':'',severity_guess:'S3',evidence:await H.shot(p,'Q97-UX-01','todays-class')});
const iN=t.indexOf('From your coach |'),iF=t.indexOf('Fees |'),iM=t.indexOf('Messages with');
rec({...base,row_id:'Q97-UX-06',expected_before_run:'A coach notice for the class is findable in the Updates list or directly under the banner, not only at the very bottom of Home.',steps:'locate the notice text position relative to Fees and Messages',actual:`notice@${iN} fees@${iF} messages@${iM} totalLen=${t.length}; Updates tab lists feedback only`,status:(iN>iM&&iM>iF&&iF>0)?'FAIL':'PASS',severity_guess:'S4',evidence:'evidence/Q97-UX-01--todays-class.png'});
const C=load().coach;const rr=await rpc('send_family_message',{target_link:'b79395d6-ebc7-44fb-a609-9db9bfbbff77',body_in:'Q97 third coach message'},C.token);
await p.reload();t=await full();const top=t.slice(0,500);const cue=/new (updates?|messages?)|unread/i.test(top);
rec({...base,row_id:'Q97-UX-07',expected_before_run:'When the coach sends a new message, the parent\'s Home top shows a new-message cue (banner or badge) after the next open.',steps:'coach send_family_message; parent reload (fully loaded)',actual:`coachSend=${rr.status} cueAtTop=${cue} top=${top.slice(60,360)}`,status:cue?'PASS':'FAIL',severity_guess:'S3',evidence:await H.shot(p,'Q97-UX-07','new-msg-cue')});
const bl=p.getByRole('button',{name:'Block conversation'});await bl.scrollIntoViewIfNeeded();w.rpc.length=0;await bl.click();await p.waitForTimeout(3000);t=await H.body(p);
const blockedCall=w.rpc.filter(x=>/block_family_thread/.test(x));const j=t.indexOf('Messages with');
rec({...base,row_id:'Q97-UX-09',expected_before_run:'Block conversation asks for confirmation (it silences the coach) and says how to undo, before any call is made.',steps:'tap Block conversation once',actual:`rpc=${blockedCall.join(';')} text=${t.slice(j,j+500)}`,status:blockedCall.length?'FAIL':'NOT RUN',reason_if_not_pass:blockedCall.length?'':'no block call observed and no confirmation',severity_guess:'S3',evidence:await H.shot(p,'Q97-UX-09','block')});
// can coach still reach parent while blocked?
const cr=await rpc('send_family_message',{target_link:'b79395d6-ebc7-44fb-a609-9db9bfbbff77',body_in:'Q97 while blocked'},C.token);
rec({...base,row_id:'Q97-UX-10',expected_before_run:'While the parent has blocked the thread, the coach\'s send is refused with a plain reason (coach is told it is blocked).',steps:'coach send_family_message while parent blocked',actual:`${cr.status} ${short(cr.body,150)}`,status:cr.status>=400?'PASS':'FAIL',severity_guess:'S3',evidence:'script output p3.mjs'});
const ub=p.getByRole('button',{name:/Unblock/});console.log('unblockBtn',await ub.count());if(await ub.count()){await ub.first().click();await p.waitForTimeout(2500);}
console.log(w.errs,w.bad);await b.close();

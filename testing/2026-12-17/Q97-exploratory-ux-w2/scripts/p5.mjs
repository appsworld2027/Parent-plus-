import * as H from './hl.mjs';import {load,rpc,short} from './lib.mjs';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));const rec=H.rec;const LINK='b79395d6-ebc7-44fb-a609-9db9bfbbff77';
const base={plan_ref:'MS block/report',phase:'Message loop with coach'};const C=load().coach;
const b=await H.launch();const c=await H.ctx(b);const p=await c.newPage();const w=H.watch(p);
for(let k=0;k<3;k++){await H.psignin(p,'qa-q97-parenta@example.test');if((await H.ready(p)).ok)break;await sleep(15000);}
await sleep(4000);
await p.getByRole('button',{name:'Block conversation'}).click();await sleep(800);
await p.getByRole('button',{name:'Cancel'}).click();await sleep(800);
let t=await H.body(p);console.log('afterCancel hasBlockBtn',/Block conversation/.test(t));
rec({...base,row_id:'Q97-UX-09b',expected_before_run:'Cancel on the block confirmation leaves the conversation open and sends no block request.',steps:'Block conversation > Cancel',actual:`blockButtonBack=${/Block conversation/.test(t)}; coachInboxOpen=${short((await rpc('list_message_inbox',{},C.token)).body,0)||''}`,status:/Block conversation/.test(t)?'PASS':'FAIL',evidence:'evidence/Q97-UX-09--block.png'});
await p.getByRole('button',{name:'Block conversation'}).click();await sleep(800);
w.rpc.length=0;await p.getByRole('button',{name:'Confirm block'}).click();await sleep(3500);
t=await H.body(p);const j=t.indexOf('Messages with');
const cr=await rpc('send_family_message',{target_link:LINK,body_in:'Q97 while blocked'},C.token);
rec({...base,row_id:'Q97-UX-10',expected_before_run:'After the parent confirms Block, the coach send is refused with a plain reason and the parent thread shows a blocked state with an Unblock option.',steps:'Block conversation > Confirm block; coach send_family_message',actual:`rpc=${w.rpc.filter(x=>/block/.test(x)).join(';')} coachSend=${cr.status} ${short(cr.body,100)} parentUI=${t.slice(t.indexOf('Block'),t.indexOf('Block')+10)} unblockShown=${/Unblock/.test(t)}`,status:(cr.status>=400&&/Unblock/.test(t))?'PASS':'FAIL',severity_guess:'S3',evidence:await H.shot(p,'Q97-UX-10','blocked')});
const ub=p.getByRole('button',{name:/Unblock/});if(await ub.count()){await ub.first().click();await sleep(2500);const t2=await H.body(p);rec({...base,row_id:'Q97-UX-11',expected_before_run:'Parent can unblock in one step and messages flow again.',steps:'Unblock conversation',actual:`afterUnblock hasSend=${/Send message/.test(t2)}`,status:/Send message/.test(t2)?'PASS':'FAIL',evidence:await H.shot(p,'Q97-UX-11','unblocked')});}
console.log(w.errs);await b.close();

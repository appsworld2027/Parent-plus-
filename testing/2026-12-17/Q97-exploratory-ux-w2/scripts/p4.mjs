import * as H from './hl.mjs';import {load,rpc,short} from './lib.mjs';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));const rec=H.rec;const LINK='b79395d6-ebc7-44fb-a609-9db9bfbbff77';
const base={plan_ref:'MS block/report',phase:'Message loop with coach'};
const b=await H.launch();const c=await H.ctx(b);const p=await c.newPage();const w=H.watch(p);const dl=[];p.on('dialog',async d=>{dl.push(d.type()+':'+d.message());await d.dismiss();});
for(let k=0;k<3;k++){await H.psignin(p,'qa-q97-parenta@example.test');if((await H.ready(p)).ok)break;await sleep(15000);}
await p.getByRole('button',{name:'Block conversation'}).scrollIntoViewIfNeeded();await sleep(3000);w.rpc.length=0;
await p.getByRole('button',{name:'Block conversation'}).click();await sleep(3000);
let t=await H.body(p);const j=t.indexOf('Messages with');const inline=/Are you sure|Block this|Cancel|Yes, block|Confirm/i.test(t.slice(j,j+900));
console.log('dialogs',dl,'inline',inline,'rpc',w.rpc.filter(x=>/block/.test(x)));
rec({...base,row_id:'Q97-UX-09',expected_before_run:'Block conversation asks for confirmation (it silences the coach) and says how to undo, before any call is made.',steps:'tap Block conversation once (dialogs captured, dismissed)',actual:`dialogs=${JSON.stringify(dl)} inlineConfirm=${inline} blockCalls=${w.rpc.filter(x=>/block/.test(x)).join(';')||'none'} text=${t.slice(j,j+330)}`,status:(dl.length||inline)?'PASS':(w.rpc.some(x=>/block/.test(x))?'FAIL':'NOT RUN'),reason_if_not_pass:'',severity_guess:'S3',evidence:await H.shot(p,'Q97-UX-09','block')});
// accept dialog and proceed
p.removeAllListeners('dialog');p.on('dialog',async d=>{dl.push('ACCEPT '+d.message());await d.accept();});
await p.getByRole('button',{name:'Block conversation'}).click();await sleep(3500);t=await H.body(p);const j2=t.indexOf('Messages with');
const C=load().coach;const cr=await rpc('send_family_message',{target_link:LINK,body_in:'Q97 while blocked'},C.token);
console.log('blocked text',t.slice(j2,j2+450));
rec({...base,row_id:'Q97-UX-10',expected_before_run:'After the parent blocks, the coach\'s send is refused with a plain reason and the parent thread shows blocked state with an Unblock button.',steps:'parent confirms Block; coach send_family_message',actual:`coachSend=${cr.status} ${short(cr.body,120)}; parentUI=${t.slice(j2,j2+300)}`,status:(cr.status>=400&&/Unblock/.test(t))?'PASS':'FAIL',severity_guess:'S3',evidence:await H.shot(p,'Q97-UX-10','blocked')});
const ub=p.getByRole('button',{name:/Unblock/});if(await ub.count()){await ub.first().click();await sleep(2500);console.log('unblocked');}
console.log(w.errs);await b.close();

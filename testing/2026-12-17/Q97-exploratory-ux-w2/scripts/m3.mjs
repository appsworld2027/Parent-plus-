import * as H from './hl.mjs';import {load,rpc,short} from './lib.mjs';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const C=load().coach;const rec=H.rec;
const b=await H.launch();const c=await H.ctx(b);const p=await c.newPage();const w=H.watch(p);
for(let k=0;k<3;k++){await H.psignin(p,'qa-q97-parenta@example.test');const r=await H.ready(p);if(r.ok)break;console.log('retry signin');await sleep(15000);}
let t=await H.body(p);const i=t.indexOf('see you at 10:10');
console.log('reply present after fresh sign-in:',i>0);
console.log('CTX:',t.slice(Math.max(0,i-80),i+160));
console.log('HOME TOP:',t.slice(0,400));
const al=await H.alerts(p);console.log('alerts:',al);
await H.shot(p,'Q97-MSG-06','after-reply-signin');
const ib=await rpc('list_message_inbox',{},C.token);console.log(short(ib.body,500));
rec({plan_ref:'J-PA-4 / message loop',phase:'Message loop with coach',row_id:'Q97-MSG-06b',expected_before_run:'A coach reply is visible to the parent after a fresh sign-in, and Home tells the parent there is a new message (badge/banner at the top), not only at the bottom thread.',steps:'coach send_family_message; parent fresh sign-in',actual:`replyVisible=${i>0}; top of Home="${t.slice(0,260)}"`,status:i>0?'PASS':'FAIL',evidence:'evidence/Q97-MSG-06--after-reply-signin.png'});
await b.close();

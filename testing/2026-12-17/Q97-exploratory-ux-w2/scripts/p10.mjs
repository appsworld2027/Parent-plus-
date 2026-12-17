import * as H from './hl.mjs';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const b=await H.launch();const c=await H.ctx(b);const p=await c.newPage();
for(let k=0;k<3;k++){await H.psignin(p,'qa-q97-parenta@example.test');if((await H.ready(p)).ok)break;await sleep(15000);}await sleep(5000);
console.log(await p.evaluate(()=>({notif:typeof Notification!=='undefined'?Notification.permission:'n/a',sw:'serviceWorker' in navigator,push:'PushManager' in window})));
const get=async()=>{const t=await H.body(p);const i=t.indexOf('Get alerts');return t.slice(i,i+260)};
const before=await get();await p.getByRole('button',{name:'Turn on notifications'}).scrollIntoViewIfNeeded();
await p.getByRole('button',{name:'Turn on notifications'}).click();const samples=[];for(let i=0;i<4;i++){await sleep(1500);samples.push(await get());}
console.log('BEFORE',before);console.log('AFTER',samples[3]);console.log('alerts',await H.alerts(p));await H.shot(p,'Q97-NOT-01','retest');
await b.close();

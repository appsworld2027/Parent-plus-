import * as H from './hl.mjs';import {short} from './lib.mjs';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));const rec=H.rec;
const base={persona:'Parent',plan_ref:'J-PA misc',phase:'Parent misc UX'};
const b=await H.launch();const c=await H.ctx(b);const p=await c.newPage();
for(let k=0;k<3;k++){await H.psignin(p,'qa-q97-parenta@example.test');if((await H.ready(p)).ok)break;await sleep(15000);}await sleep(5000);
await p.getByRole('link',{name:'Open Coach space'}).click();const seen=[];for(let i=0;i<6;i++){await sleep(2500);seen.push(((await H.body(p)).slice(0,90)));}
console.log(seen,p.url());
const t=await H.body(p);
rec({...base,row_id:'Q97-UX-08',expected_before_run:'A parent-only account that taps "Coach space" lands on a clear screen (coach sign-up or explanation) within a few seconds and can get back to Parent space; never stuck on a loading line.',steps:'tap Coach space on Parent Home; sample 15 s',actual:`url=${p.url().replace(H.BASE,'')} samples=${JSON.stringify(seen.slice(0,1))}..${JSON.stringify(seen.slice(-1))}`,status:/Opening your workspace/.test(t)?'FAIL':'PASS',severity_guess:'S3',evidence:await H.shot(p,'Q97-UX-08','coach-space-15s')});
await b.close();

import * as H from './hl.mjs';import {load,rpc,short} from './lib.mjs';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));const rec=H.rec;
const base={plan_ref:'J-PA misc',phase:'Parent misc UX'};
const b=await H.launch();const c=await H.ctx(b);const p=await c.newPage();const w=H.watch(p);const dl=[];p.on('dialog',async d=>{dl.push(d.message());await d.dismiss();});
for(let k=0;k<3;k++){await H.psignin(p,'qa-q97-parenta@example.test');if((await H.ready(p)).ok)break;await sleep(15000);}await sleep(6000);
let t=await H.body(p);const j=t.indexOf('Fees');
rec({...base,persona:'Parent',row_id:'Q97-MON-03',expected_before_run:'After "I have paid" and a reload the Fees block still shows that a payment claim is waiting for the coach (not the raw Pay button again).',steps:'reload after claiming payment',actual:t.slice(j,j+300),status:/waiting|Sent|confirm|claimed|check/i.test(t.slice(j,j+300))?'PASS':'FAIL',severity_guess:'S3',evidence:await H.shot(p,'Q97-MON-03','claim-after-reload')});
// Explore: disconnect confirm
await p.getByRole('tab',{name:'Parent Explore'}).click();await sleep(2500);
const d=p.getByRole('button',{name:/Disconnect QA-Q97 Academy/});w.rpc.length=0;await d.scrollIntoViewIfNeeded();await d.click();await sleep(2500);t=await H.body(p);
const inline=/Are you sure|Confirm|Cancel|ends at once|Keep/i.test(t);const calls=w.rpc.filter(x=>/disconnect/.test(x));
rec({...base,persona:'Parent',row_id:'Q97-UX-12',expected_before_run:'Disconnect from a coach asks for confirmation and explains the effect (updates stop) before any request is sent.',steps:'Explore > Disconnect QA-Q97 Academy (browser dialogs dismissed)',actual:`dialogs=${JSON.stringify(dl)} inlineConfirm=${inline} disconnectCalls=${calls.join(';')||'none'} text=${t.slice(t.indexOf('Connected coaches'),t.indexOf('Connected coaches')+420)}`,status:(calls.length&&!inline&&!dl.length)?'FAIL':(inline||dl.length?'PASS':'NOT RUN'),severity_guess:'S2',evidence:await H.shot(p,'Q97-UX-12','disconnect')});
// cancel confirm if inline
const cn=p.getByRole('button',{name:/^Cancel|Keep/});if(await cn.count())await cn.first().click();
// Explore copy review
t=await H.body(p);console.log('EXPLORE:',t.slice(0,900));
// Coach space tap
await p.getByRole('link',{name:'Open Coach space'}).click().catch(()=>{});await sleep(6000);t=await H.body(p);
rec({...base,persona:'Parent',row_id:'Q97-UX-08',expected_before_run:'A parent-only account that taps "Coach space" lands on a clear screen (coach sign-up or explanation) and can get back to Parent space; no stuck loading text.',steps:'tap Coach space on Parent Home; wait 6 s',actual:`url=${p.url().replace(H.BASE,'')} text=${t.slice(0,260)}`,status:/Opening your workspace/.test(t)?'FAIL':'PASS',severity_guess:'S3',evidence:await H.shot(p,'Q97-UX-08','coach-space-6s')});
console.log(w.errs);await b.close();

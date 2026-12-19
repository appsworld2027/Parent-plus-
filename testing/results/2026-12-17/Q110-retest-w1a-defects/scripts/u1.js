const L=require('./lib');const full=async p=>(await p.locator('body').innerText()).replace(/\n+/g,' | ');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,'qa-q110-ownera@example.test');await p.waitForTimeout(4000);
// 6309 insights estimator
await p.getByRole('button',{name:/A little look at your coaching world/}).waitFor({timeout:30000});await p.getByRole('button',{name:/A little look at your coaching world/}).click();await p.waitForTimeout(3500);
let t=await full(p);const wk=(t.match(/Weekly classes[^|]*\|?[^|]*/)||[''])[0];
const before=t.slice(t.indexOf('Your time'),t.indexOf('Your time')+300);
for(let i=0;i<3;i++){await p.getByRole('button',{name:/^(More|\+|Save more|Increase)/i}).last().click().catch(()=>{});await p.waitForTimeout(700);}
t=await full(p);const est=t.slice(t.indexOf('Your time'),t.indexOf('Your time')+420);const sh1=await L.shot(p,'Q110-6309','insights');
console.log('WEEK:',wk,'|| EST:',est);
const cl=(est.match(/Classes a week[^|]*\|?\s*(\d+)/)||[])[1];
L.R('QA-DEF-6309',/Classes a week[^|]*:?\s*\|?\s*0\b/.test(est)||/Add your classes/.test(est)?'STILL FAILS':'FIXED ON THIS BUILD',`screen shows "${wk.slice(0,60)}"; estimator text: ${est.slice(0,300)}`,sh1);
// 6310 grammar
const g=t.match(/\b1 hours\b[^|]{0,30}/);const anyHours=(t.match(/\b\d+(\.\d+)? hours? a week[^|]{0,30}/g)||[]);
console.log('hours phrases',anyHours);
L.R('QA-DEF-6310',g?'STILL FAILS':(anyHours.length?'NOT REPRODUCIBLE':'BLOCKED'),`hour phrases on screen: ${JSON.stringify(anyHours)}; "1 hours" present: ${!!g}. The coach here teaches 0 to 3 classes a week, so the exact "1 hour a week" case may not be on screen; source check done separately`,sh1);
await b.close();})();

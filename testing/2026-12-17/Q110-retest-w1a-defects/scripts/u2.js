const L=require('./lib');const full=async p=>(await p.locator('body').innerText()).replace(/\n+/g,' | ');
const W=async p=>{await p.getByRole('button',{name:/A little look at your coaching world/}).waitFor({timeout:40000});};
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,'qa-q110-ownera@example.test');await W(p);
// 6313
await L.menu(p,'Settings and account');await p.getByRole('button',{name:'Your personal style',exact:true}).click();await p.waitForTimeout(3000);
await p.getByRole('button',{name:'Return to original V4 look'}).click();await p.waitForTimeout(2500);
await p.getByRole('tab',{name:/Today/}).click();await p.waitForTimeout(6000);const td=await full(p);
const pers=/Little strokes|Big imagination|YOUR CLASSES ARE READY|Make it yours|Peek at your plan|coachplus\./.test(td);
const e1=await L.shot(p,'Q110-6313','today-after-original-no-reload');
L.R('QA-DEF-6313',pers?'STILL FAILS':'FIXED ON THIS BUILD',`after Return to original V4 look and tapping Today (no reload): personalised markers present=${pers}. Text: ${td.slice(0,260)}`,e1);
await p.reload();await W(p).catch(()=>{});await p.waitForTimeout(4000);const td2=await full(p);console.log('after reload personalised markers:',/Make it yours|Peek at your plan|coachplus\./.test(td2));
// restore
await L.menu(p,'Settings and account');await p.getByRole('button',{name:'Your personal style',exact:true}).click();await p.waitForTimeout(3000);
await p.getByRole('button',{name:/Use my personalised look/}).click().catch(e=>console.log('no restore btn'));await p.waitForTimeout(2000);
console.log(JSON.stringify(w));await b.close();})().catch(e=>console.error(e.message.slice(0,300)));

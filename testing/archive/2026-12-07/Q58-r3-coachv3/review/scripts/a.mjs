import * as R from './rv.mjs';
const b=await R.launch();
const mk=async(extra={})=>R.signin(b,'coach',extra);
const waitNeeds=async p=>{await p.getByRole('tab',{name:'Today',exact:true}).waitFor({timeout:60000}); for(let i=0;i<20;i++){const t=await R.text(p,6000); if(/Needs you/.test(t)&&!/Checking/.test(t.split('Needs you')[1]?.slice(0,80)||'Checking')) return t; await p.waitForTimeout(1500);} return await R.text(p,6000);};
const needs=t=>{const i=t.indexOf('Needs you');return t.slice(i,i+140).replace(/\n/g,' | ');};
// X-006 / X-009 / X-020
let [c,p]=await mk();
let t=await waitNeeds(p); console.log('X009 plural:',needs(t)); await R.shot(p,'coach-needs-you-X-009','R01-plural');
console.log('X020 cards:', ['Needs you','Messages','Wrap up today','Follow-ups'].map(k=>k+':'+t.includes(k)).join(' ')); await p.evaluate(()=>window.scrollTo(0,0)); await R.shot(p,'coach-needs-you-X-020','R01-today-cards');
await p.reload({waitUntil:'networkidle'}); t=await waitNeeds(p); console.log('X006 reload:',needs(t));
const [c2,p2]=await mk(); t=await waitNeeds(p2); console.log('X006 second ctx:',needs(t)); await R.shot(p2,'coach-needs-you-X-006','R01-second-device');

// CP7.1-H: full Today text
await p.reload({waitUntil:'networkidle'}); t=await waitNeeds(p); console.log('TODAY FULL:',t.replace(/\n/g,' | ').slice(0,1800));
// SC-005 nav overlap
const bx=await p.evaluate(()=>{const tabs=[...document.querySelectorAll('[role=tab]')].find(e=>/Post/.test(e.innerText));const r=[...tabs.querySelectorAll('*')].map(e=>({t:e.innerText,b:e.getBoundingClientRect().toJSON()}));return r.slice(0,6);}); console.log('POSTNAV',JSON.stringify(bx.map(x=>[x.t,Math.round(x.b.top),Math.round(x.b.bottom)])));
await R.shot(p,'coach-v3-nav-today-SC-005','R01-nav');
// Q7-001 follow-up validation, Q7-007 reload loses text
const title=p.getByLabel('Follow-up title',{exact:true}), due=p.getByLabel('Follow-up due date',{exact:true}), add=p.getByRole('button',{name:'Add follow-up',exact:true});
await title.scrollIntoViewIfNeeded(); await title.fill(''); await due.fill(''); await add.click(); await p.waitForTimeout(1200);
console.log('FU empty:',(await R.text(p,12000)).split('\n').filter(l=>/Enter|due/i.test(l)).slice(0,4).join(' | ')); await R.shot(p,'coach-v3-nav-today-Q7-001','R01-empty');
await title.fill('Call someone'); await due.fill('abc'); await add.click(); await p.waitForTimeout(1200);
console.log('FU abc:',(await R.text(p,12000)).split('\n').filter(l=>/Enter|YYYY/i.test(l)).slice(0,4).join(' | '));
await title.fill('Half typed follow up'); await p.reload({waitUntil:'networkidle'}); await waitNeeds(p); await title.scrollIntoViewIfNeeded();
console.log('FU after reload value:',JSON.stringify(await title.inputValue()),'notice:',/draft|restored|unsaved/i.test(await R.text(p,12000))); await R.shot(p,'coach-v3-nav-today-Q7-007','R01-after-reload');
await b.close();

const L=require('./lib');const {row,PH}=L;
(async()=>{const b=await L.launch();const base={plan_ref:'J-AS-4-V4',persona:'Academy staff / owner',phase:PH[4]};
const out={};
for(const e of ['coach','admin','owner']){const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,`qa-q70-${e}@example.test`);await p.waitForTimeout(12000);
const lab=e==='coach'?'Maths Grade 6':'Maths Grade 6';
const chips=p.getByText(lab,{exact:true});console.log(e,'chips',await chips.count());
await p.getByText('Announcement',{exact:false}).first().scrollIntoViewIfNeeded().catch(()=>{});
const ta=p.locator('textarea[aria-label="Announcement message"]');const pre=await p.evaluate(()=>{const t=document.querySelector('textarea[aria-label="Announcement message"]');const r=t.closest('div').parentElement.parentElement;return r.innerText.slice(0,500)});console.log(e,'CARD',pre.replace(/\n+/g,' | '));
await ta.fill('Maths test on Monday; bring compass box. QA fictional by '+e);
await p.getByRole('button',{name:'Post announcement'}).click();await p.waitForTimeout(6000);const al=await L.alerts(p);const t=await L.body(p);out[e]=al+' || '+(t.match(/Posted[^|]*/)||[''])[0];console.log(e,'RESULT',out[e]);await L.shot(p,'Q70-AS4-06',e);await c.close();}
await b.close();})();

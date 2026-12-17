const L=require('./lib');
(async()=>{const b=await L.launch();
for(const e of ['coach','admin','owner']){const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,`qa-q70-${e}@example.test`);await p.waitForTimeout(6000);
await p.getByText('Maths Grade 6',{exact:true}).last().click();await p.waitForTimeout(1500);
await p.locator('textarea[aria-label="Announcement message"]').fill('Maths test on Monday; bring compass box. QA '+e);
await p.getByRole('button',{name:'Post announcement'}).click();await p.waitForTimeout(5000);
const t=(await p.locator('body').innerText()).replace(/\n+/g,' | ');console.log(e,'ALERT',await L.alerts(p),'|',t.slice(0,300),'|',t.match(/.{0,150}Post announcement.{0,250}/)?.[0]);await L.shot(p,'e16',e);console.log(JSON.stringify(w.reqs));await c.close();}
await b.close();})();

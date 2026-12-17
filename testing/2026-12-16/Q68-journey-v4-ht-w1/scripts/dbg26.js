const L=require('./lib');
(async()=>{const b=await L.launch();let c=await L.ctx(b);let p=await c.newPage();
c.on('page',async pg=>{console.log('POPUP',pg.url())});
await p.addInitScript(()=>{window.open=(u)=>{console.log('OPEN '+u);window.__opened=u;return null;};});
p.on('console',m=>{if(/OPEN/.test(m.text()))console.log(m.text())});
await L.signin(p,'qa-q68-coach@example.test');await p.waitForTimeout(12000);
await L.goTab(p,'Fees');await p.waitForTimeout(4000);await p.getByRole('button',{name:/Open invoice for Aarav QA/}).click();await p.waitForTimeout(3500);
await p.getByRole('button',{name:'Remind parent on WhatsApp'}).click();await p.waitForTimeout(3500);console.log('URL',p.url(),await p.evaluate(()=>window.__opened));const t=await L.body(p);console.log(t.slice(0,600));console.log(await L.alerts(p));
await b.close();})();

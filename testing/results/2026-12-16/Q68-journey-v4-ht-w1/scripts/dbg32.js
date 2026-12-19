const L=require('./lib');
(async()=>{const b=await L.launch();let c=await L.ctx(b);let p=await c.newPage();
await L.signin(p,'qa-q68-coach@example.test');await p.waitForTimeout(12000);
await L.goTab(p,'Fees');await p.waitForTimeout(4000);let t=await p.evaluate(()=>document.body.innerText.replace(/\n+/g,' | '));console.log(t.slice(60,800));
await p.getByRole('button',{name:/Open invoice for Aarav QA/}).click();await p.waitForTimeout(3500);t=await p.evaluate(()=>document.body.innerText.replace(/\n+/g,' | '));console.log('INV',t.slice(60,1400));await L.btns(p);await L.shot(p,'dbg','claim-coach');
await b.close();})();

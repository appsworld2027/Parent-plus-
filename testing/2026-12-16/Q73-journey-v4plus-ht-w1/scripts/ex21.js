const L=require('./lib');const full=async p=>(await p.locator('body').innerText()).replace(/\n+/g,' | ');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,'qa-q73-coach@example.test');await p.waitForTimeout(3500);
await p.getByRole('button',{name:'A little look at your coaching world'}).click();await p.waitForTimeout(2500);const t=await full(p);console.log(t.slice(0,2500));await b.close();})();

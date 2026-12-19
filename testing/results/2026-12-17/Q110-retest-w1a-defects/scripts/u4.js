const L=require('./lib');const full=async p=>(await p.locator('body').innerText()).replace(/\n+/g,' | ');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,'qa-q110-ownera@example.test');await p.getByRole('button',{name:/Your own page/}).first().waitFor({timeout:40000});
await p.getByRole('button',{name:/Your own page/}).first().click();await p.waitForTimeout(6000);
console.log((await full(p)).slice(0,2500));await L.btns(p);await L.shot(p,'Q110-u4','ownpage');await b.close();})();

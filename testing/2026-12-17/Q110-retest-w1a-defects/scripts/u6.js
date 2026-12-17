const L=require('./lib');const full=async p=>(await p.locator('body').innerText()).replace(/\n+/g,' | ');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await L.parentIn(p,'qa-q110-parenta@example.test');await p.waitForTimeout(8000);
console.log((await full(p)).slice(0,1800));await L.btns(p);await L.shot(p,'Q110-u6','parent-home');await b.close();})();

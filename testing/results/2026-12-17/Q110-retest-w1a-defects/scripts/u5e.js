const L=require('./lib');const full=async p=>(await p.locator('body').innerText()).replace(/\n+/g,' | ');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,'qa-q110-ownera@example.test');await p.getByRole('button',{name:/Write feedback for parents/}).waitFor({timeout:40000});
await p.getByRole('button',{name:/Write feedback for parents/}).click();let t='';
for(let i=0;i<20;i++){await p.waitForTimeout(2000);t=await full(p);if(/Make progress visible|could not load/.test(t))break;}
console.log(t.slice(0,1500));await L.shot(p,'Q110-6307','write-feedback-run3');await b.close();})();

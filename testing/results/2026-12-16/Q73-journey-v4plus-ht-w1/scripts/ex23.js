const L=require('./lib');const full=async p=>(await p.locator('body').innerText()).replace(/\n+/g,' | ');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,'qa-q73-coach@example.test');await p.waitForTimeout(3500);
await p.getByRole('button',{name:'Your own page',exact:true}).click();await p.waitForTimeout(3500);
console.log((await full(p)).slice(0,3500));await L.btns(p);await L.shot(p,'Q73-ex','pagedraft');console.log(JSON.stringify(w));await b.close();})();

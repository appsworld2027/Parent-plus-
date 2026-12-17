const L=require('./lib');const full=async p=>(await p.locator('body').innerText()).replace(/\n+/g,' | ');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,'qa-q73-coach@example.test');await p.waitForTimeout(3500);
await p.getByRole('button',{name:'Your own page',exact:true}).click();await p.waitForTimeout(3500);
console.log(JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('input,textarea')].map(e=>[e.getAttribute('aria-label')||e.placeholder,e.value,e.type]))));
await p.getByRole('button',{name:'Share page by link'}).click();await p.waitForTimeout(3000);console.log((await full(p)).slice(0,300));
const t=await full(p);console.log(t.slice(t.indexOf('Share page by link')-300,t.indexOf('Share page by link')+900));
console.log(JSON.stringify(w));await L.shot(p,'Q73-ex','share1');await b.close();})();

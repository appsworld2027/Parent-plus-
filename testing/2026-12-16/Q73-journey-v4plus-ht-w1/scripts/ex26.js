const L=require('./lib');const full=async p=>(await p.locator('body').innerText()).replace(/\n+/g,' | ');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
p.on('response',r=>{if(r.url().includes('supabase'))console.log(r.request().method(),r.url().split('supabase.co')[1].slice(0,70),r.status())});
await p.goto(L.BASE+'/c/qa-q73-drawing');await p.waitForTimeout(5000);
console.log(await full(p));await L.btns(p);console.log(await p.title());console.log(JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('meta')].map(m=>[m.name||m.getAttribute('property'),m.content]).filter(x=>x[0]))));
await L.shot(p,'Q73-ex','public');await b.close();})();

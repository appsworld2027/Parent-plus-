const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,`qa-q70-coach@example.test`);await p.waitForTimeout(4000);
await L.openAtt(p,/Open attendance for Maths Grade 6 at 06:30/);
console.log(await p.evaluate(()=>[...document.querySelectorAll('[role=radio],[role=button],[role=checkbox]')].filter(e=>e.offsetParent).map(e=>e.getAttribute('role')+':'+(e.getAttribute('aria-label')||e.innerText)).slice(0,30)));
await b.close();})();

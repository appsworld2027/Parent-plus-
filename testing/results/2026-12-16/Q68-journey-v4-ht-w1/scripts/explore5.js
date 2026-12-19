const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,'qa-q68-coach@example.test');await p.waitForTimeout(2500);
// Today quick start form
const labels=async()=>console.log(JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('input,textarea,select,button')].filter(e=>e.offsetParent).map(e=>e.tagName[0]+':'+(e.getAttribute('aria-label')||e.placeholder||e.innerText||e.name||'').slice(0,50)))));
await labels();
await b.close();})();

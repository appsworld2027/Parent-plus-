const L=require('./lib');
(async()=>{const b=await L.launch();let ca=await L.ctx(b);let q=await ca.newPage();
await L.parentIn(q,'qa-q68-parenta@example.test');await q.waitForTimeout(6000);
const full=await q.evaluate(()=>document.body.innerText.replace(/\n+/g,' | '));const i=full.indexOf('Fees');console.log(full.slice(i,i+900));
console.log(await q.evaluate(()=>[...document.querySelectorAll('button,a')].filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||e.innerText).slice(0,60)).filter(x=>/paid|fee|upi|receipt|pay/i.test(x))));
await L.shot(q,'dbg','parent-fees');
await b.close();})();

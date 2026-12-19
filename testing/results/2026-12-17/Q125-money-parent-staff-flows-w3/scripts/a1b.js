const L=require('./lib');
(async()=>{const b=await L.launch();const p=await (await L.ctx(b)).newPage();
await L.signin(p,'qa-q125-owner@example.test');await p.waitForTimeout(7000);
console.log(await p.evaluate(()=>[...document.querySelectorAll("[role=checkbox],input[type=checkbox],[role=switch]")].map(e=>e.tagName+" "+e.getAttribute("role")+" "+(e.getAttribute("aria-label")||e.innerText)+" "+e.getAttribute("aria-checked")+" disabled="+e.getAttribute("aria-disabled"))));await b.close()})();

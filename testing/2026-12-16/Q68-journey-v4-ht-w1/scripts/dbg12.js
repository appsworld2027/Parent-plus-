const L=require('./lib');
(async()=>{const b=await L.launch();let c=await L.ctx(b);let p=await c.newPage();
await L.signin(p,'qa-q68-coach@example.test');await p.waitForTimeout(15000);let t=await L.body(p);console.log(t.slice(0,200));console.log(await p.evaluate(()=>[...document.querySelectorAll("button")].map(e=>e.getAttribute("aria-label")||"").filter(x=>/famil|Announce|connected/i.test(x))));
await b.close();})();

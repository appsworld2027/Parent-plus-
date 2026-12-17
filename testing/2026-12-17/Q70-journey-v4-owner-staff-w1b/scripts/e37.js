const L=require('./lib');
(async()=>{const b=await L.launch();
const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,`qa-q70-owner@example.test`);await p.waitForTimeout(15000);
const t=await p.locator('body').innerText();const i=t.indexOf('Today’s classes');console.log(t.slice(i,i+700).replace(/\n+/g,' | '));
console.log(await p.evaluate(()=>[...document.querySelectorAll('button')].map(b=>b.getAttribute('aria-label')||b.innerText).filter(x=>/attendance|classes/i.test(x))));
await b.close();})();

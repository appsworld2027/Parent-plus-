const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const q=await c.newPage();
await L.parentIn(q,'qa-q69-parent1@example.test');await q.waitForTimeout(8000);
const t=await L.body(q);console.log('MSG',t.slice(t.indexOf('Messages with'),t.indexOf('Messages with')+400));
console.log(JSON.stringify(await q.evaluate(()=>[...document.querySelectorAll('textarea,input,button')].filter(e=>e.offsetParent).map(e=>e.tagName[0]+':'+(e.getAttribute('aria-label')||e.placeholder||e.innerText||'').slice(0,50)))));
await b.close();})().catch(e=>console.log('ERR',e.message))

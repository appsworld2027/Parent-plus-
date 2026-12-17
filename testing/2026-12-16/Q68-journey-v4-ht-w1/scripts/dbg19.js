const L=require('./lib');
(async()=>{const b=await L.launch();let ca=await L.ctx(b);let q=await ca.newPage();
await L.parentIn(q,'qa-q68-parenta@example.test');await q.waitForTimeout(6000);
const full=await q.evaluate(()=>document.body.innerText);const i=full.indexOf('From your coach');console.log(full.slice(i,i+400).replace(/\n+/g,' | '));console.log('other names',/Meera|Kabir|Diya/.test(full));await L.shot(q,'Q68-J4-12','announce-parent');
await b.close();})();

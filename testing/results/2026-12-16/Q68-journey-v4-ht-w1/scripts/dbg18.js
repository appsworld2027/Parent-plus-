const L=require('./lib');
(async()=>{const b=await L.launch();let ca=await L.ctx(b);let q=await ca.newPage();
await L.parentIn(q,'qa-q68-parenta@example.test');await q.waitForTimeout(5000);
const full=await q.evaluate(()=>document.body.innerText);console.log('home has notebook?',/notebook/.test(full),full.length);
for(const n of ['Week','Together','Explore','Home']){await q.getByText(n,{exact:true}).last().click({timeout:5000}).catch(e=>console.log('noclick',n));await q.waitForTimeout(2500);const t=await q.evaluate(()=>document.body.innerText);console.log(n,/notebook|From your coach/.test(t),t.length);}
await b.close();})();

const L=require('./lib');
(async()=>{const b=await L.launch();let ca=await L.ctx(b);let q=await ca.newPage();
await L.parentIn(q,'qa-q68-parenta@example.test');await q.waitForTimeout(6000);
await q.getByRole('button',{name:/Pay ₹.* by UPI/}).click();await q.waitForTimeout(3000);
await q.getByRole('button',{name:'I have paid'}).click();await q.waitForTimeout(3500);
const full=await q.evaluate(()=>document.body.innerText.replace(/\n+/g,' | '));const i=full.indexOf('Fees');console.log(full.slice(i,i+800));
console.log(await q.evaluate(()=>[...document.querySelectorAll('button,input,a')].filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||e.placeholder||e.innerText).slice(0,60)).slice(0,60)));
await L.shot(q,'Q68-J5-11','parent-claim');
await b.close();})();

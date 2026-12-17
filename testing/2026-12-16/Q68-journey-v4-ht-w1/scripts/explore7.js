const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,'qa-q68-coach@example.test');await p.waitForTimeout(2500);
console.log('TODAY',(await L.body(p)).slice(0,1800));
await L.shot(p,'explore','today2');
await p.getByRole('button',{name:'Open classes and attendance'}).click();await p.waitForTimeout(2500);console.log('ATT',await L.body(p));
const btns=async()=>console.log(JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('input,textarea,select,button')].filter(e=>e.offsetParent).map(e=>e.tagName[0]+':'+(e.getAttribute('aria-label')||e.placeholder||e.innerText||e.name||'').slice(0,60)))));
await btns();
await b.close();})();

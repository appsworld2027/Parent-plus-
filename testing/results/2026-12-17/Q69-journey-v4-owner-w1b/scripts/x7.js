const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,'qa-q69-ownera@example.test');await L.ready(p);
await L.goTab(p,'Schedule');await p.waitForTimeout(3000);
await p.getByRole('button',{name:'Add a class'}).click();await p.waitForTimeout(2500);
console.log('ADD',(await L.body(p)).slice(100,1800));console.log(JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('input,select,textarea,[role=radio],[role=checkbox],button')].filter(e=>e.offsetParent).map(e=>e.tagName[0]+(e.getAttribute('role')||'')+':'+(e.getAttribute('aria-label')||e.placeholder||e.innerText||'').slice(0,40)))));await L.shot(p,'x7','addclass');
await b.close();})()

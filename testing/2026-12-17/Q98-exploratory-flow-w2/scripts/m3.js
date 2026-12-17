const L=require('./lib');const {shot,body,alerts}=L;
(async()=>{const b=await L.launch();const cc=await L.ctx(b);const p=await cc.newPage();await L.signin(p,'qa-q98-coach@example.test');
console.log('ready',await L.ready(p,'Post announcement'));await p.waitForTimeout(3000);
const t=await body(p);const k=t.indexOf('Needs you');console.log(t.slice(k,k+500));await shot(p,'m3','coach-today');
console.log(await p.evaluate(()=>[...document.querySelectorAll('button')].filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||e.innerText).slice(0,60)).filter(x=>/message|inbox|famil|need/i.test(x))));
await b.close();})();

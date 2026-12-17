const L=require('./lib');(async()=>{const {b,p}=await L.ctx();await L.login(p,'qa-q95-coach@example.test',3000);
await L.menu(p,'Quick start');console.log(await L.txt(p,2000));
console.log(await p.evaluate(()=>[...document.querySelectorAll('input,textarea')].map(e=>(e.getAttribute('aria-label')||e.placeholder||e.name)+'='+e.value)));await L.shot(p,'quickstart',true);await b.close()})()

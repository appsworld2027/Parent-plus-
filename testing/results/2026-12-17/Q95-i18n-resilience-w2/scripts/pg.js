const L=require('./lib');(async()=>{const {b,p}=await L.ctx();await L.login(p,'qa-q95-coach@example.test',4000);
await L.menu(p,'My Class Page');await p.waitForTimeout(9000);console.log(await L.txt(p,4500));
console.log(await p.evaluate(()=>[...document.querySelectorAll('input,textarea')].map(e=>(e.getAttribute('aria-label')||e.placeholder||e.name)+'='+e.value)));
await L.shot(p,'page-editor-hi',true);await b.close()})()

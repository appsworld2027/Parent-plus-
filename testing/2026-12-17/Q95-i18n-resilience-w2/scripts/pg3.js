const L=require('./lib');(async()=>{const {b,p}=await L.ctx();await L.login(p,'qa-q95-coach@example.test',4000);
await L.menu(p,'My Class Page');await p.waitForTimeout(9000);
console.log((await L.txt(p,600)).replace(/\n/g,' | '));
console.log(await p.evaluate(()=>[...document.querySelectorAll('input,textarea')].map(e=>(e.getAttribute('aria-label')||e.placeholder)+'='+e.value.slice(0,30))));
await p.getByRole('button',{name:'Share page by link'}).click();
for(let i=0;i<6;i++){await p.waitForTimeout(2000);const t=await L.txt(p,6000);console.log(i,t.split('\n').filter(l=>/Shared|shared|ready|published|Publish|Link copied|could not|error|Try again|Nothing/i.test(l)).join(' || '));}
await L.shot(p,'page-shared2',true);await b.close()})()

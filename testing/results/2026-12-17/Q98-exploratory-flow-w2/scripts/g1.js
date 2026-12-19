const L=require('./lib');const {shot,body,alerts}=L;
(async()=>{const b=await L.launch();const cc=await L.ctx(b);const p=await cc.newPage();await L.signin(p,'qa-q98-coach@example.test');await L.ready(p,'Post announcement');
for(let i=0;i<3;i++){await p.waitForTimeout(10000);if(await p.getByText('Reply to').count())break;await p.getByRole('button',{name:'Try again'}).first().click().catch(()=>{});}
console.log(await p.evaluate(()=>[...document.querySelectorAll('button')].filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||e.innerText).slice(0,70)).filter(x=>/repl|messag/i.test(x))));
await b.close();})();

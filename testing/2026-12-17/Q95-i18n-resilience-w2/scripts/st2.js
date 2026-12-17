const L=require('./lib');(async()=>{const {b,p}=await L.ctx();await L.login(p,'qa-q95-coach@example.test',4000);
for(let i=0;i<2;i++){await p.getByRole('tab',{name:'Students'}).click();await p.waitForTimeout(3000);
console.log((await p.evaluate(()=>[...document.querySelectorAll('*')].filter(e=>e.children.length===0&&e.innerText&&/Anna|José|Zoë|O'Brien|आरव|சுபா|रामचंद्रन/.test(e.innerText)&&e.innerText.length<40).map(e=>e.innerText))).join(' / '));await p.reload({waitUntil:'networkidle'});await p.waitForTimeout(3000);}
await b.close()})()

const L=require('./lib');(async()=>{const {b,p}=await L.ctx();await L.login(p,'qa-q93-coach@example.test',5000);
await p.getByRole('tab',{name:'Fees'}).click();await p.waitForTimeout(3000);
let d=await L.dump(p);console.log(d.text.replace(/\n+/g,' | ').slice(60,900));
await p.getByRole('button',{name:'Create monthly invoices'}).click({timeout:120000});await p.waitForTimeout(3000);
d=await L.dump(p);console.log('INV SCREEN',d.text.replace(/\n+/g,' | ').slice(60,500));
const r=p.getByRole('button',{name:'Retry pending fee save'});if(await r.count()){await r.click();await p.waitForTimeout(15000);console.log('after retry',(await L.dump(p)).text.replace(/\n+/g,' | ').slice(60,600));}
await b.close()})()

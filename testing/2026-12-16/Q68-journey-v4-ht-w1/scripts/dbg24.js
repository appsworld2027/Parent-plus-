const L=require('./lib');
(async()=>{const b=await L.launch();let c=await L.ctx(b);let p=await c.newPage();
p.on('response',async r=>{if(r.status()>=400&&r.url().includes('supabase'))console.log(r.status(),r.request().method(),r.url().split('supabase.co')[1].slice(0,90),(await r.text().catch(()=>'')).slice(0,300))});
await L.signin(p,'qa-q68-coach@example.test');await p.waitForTimeout(12000);
await L.goTab(p,'Fees');await p.waitForTimeout(3000);
await p.getByRole('button',{name:'Create monthly invoices'}).click();await p.waitForTimeout(3500);await p.getByRole('button',{name:'Dec',exact:true}).click();await p.waitForTimeout(2500);
await p.getByRole('button',{name:'Create these invoices'}).click();await p.waitForTimeout(9000);
const t=await p.evaluate(()=>document.body.innerText.replace(/\n+/g,' | '));console.log(t.slice(0,900));console.log(await L.alerts(p));await L.shot(p,'dbg','create-inv');
await b.close();})();

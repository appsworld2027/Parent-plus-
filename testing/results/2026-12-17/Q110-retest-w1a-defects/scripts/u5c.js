const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
p.on('response',async r=>{const u=r.url();if(r.status()>=400&&u.includes('supabase'))console.log('ERR',r.status(),r.request().method(),u.split('supabase.co')[1].slice(0,120),(await r.text().catch(()=>'')).slice(0,200));});
p.on('requestfailed',r=>console.log('FAILED',r.url().slice(0,100),r.failure()?.errorText));
p.on('console',m=>{if(['error','warning'].includes(m.type()))console.log('CONSOLE',m.type(),m.text().slice(0,250))});
p.on('pageerror',e=>console.log('PAGEERR',e.message.slice(0,200)));
await L.signin(p,'qa-q110-ownera@example.test');await p.getByRole('button',{name:/Write feedback for parents/}).waitFor({timeout:40000});
await p.getByRole('button',{name:/Write feedback for parents/}).click();await p.waitForTimeout(25000);await b.close();})();

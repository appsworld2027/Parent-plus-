const L=require('./lib');
(async()=>{const b=await L.launch();let c=await L.ctx(b);let p=await c.newPage();
p.on('response',r=>{if(r.url().includes('supabase.co'))console.log(r.status(),r.request().method(),r.url().split('supabase.co')[1].slice(0,80))});
p.on('requestfailed',r=>console.log('FAILED',r.url().slice(0,100),r.failure()?.errorText));
await L.signin(p,'qa-q68-coach@example.test');await p.waitForTimeout(15000);console.log((await L.body(p)).slice(0,300));
await b.close();})();

const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
p.on('requestfailed',r=>console.log('REQFAIL',r.url().slice(0,100),r.failure().errorText));p.on('response',r=>{if(r.status()>=400)console.log('HTTP',r.status(),r.url().slice(0,110))});
const t0=Date.now();await L.signin(p,`qa-q69-coacha@example.test`);
try{await p.getByRole('tab',{name:/Today/}).waitFor({timeout:40000});console.log('ok',Date.now()-t0)}catch{console.log('FAIL',(await L.body(p)).slice(0,200))}
await b.close();})()

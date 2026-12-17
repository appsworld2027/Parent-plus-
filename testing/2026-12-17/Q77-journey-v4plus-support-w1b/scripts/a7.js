const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const t0=Date.now();
p.on('response',r=>{if(r.url().includes('supabase.co'))console.log(Math.round((Date.now()-t0)/1000)+'s',r.request().method(),r.status(),r.url().split('supabase.co')[1].slice(0,70))});
p.on('requestfailed',r=>console.log(Math.round((Date.now()-t0)/1000)+'s RF',r.url().split('supabase.co')[1]?.slice(0,60),r.failure()?.errorText));
await p.goto(L.BASE+'/');await p.getByRole('textbox',{name:'Email address'}).fill('qa-q77-solo@example.test');await p.getByLabel('Password',{exact:true}).fill(L.PW);await p.getByRole('button',{name:'Sign in',exact:true}).click();
for(let i=0;i<14;i++){await p.waitForTimeout(3000);if(await p.getByRole('tab',{name:/Today/}).count()||await p.getByLabel('Your name',{exact:true}).count()){console.log('IN',Date.now()-t0);break;}}
console.log((await L.body(p)).slice(0,500));await b.close();})();

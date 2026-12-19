const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
p.on('requestfailed',r=>console.log('RF',r.url().slice(0,100),r.failure()?.errorText));p.on('response',r=>{if(r.url().includes('supabase'))console.log('R',r.status(),r.url().slice(0,100))});
await p.goto(L.BASE+'/');await p.getByRole('button',{name:'Create an account'}).click();await p.getByRole('textbox',{name:'Email address'}).fill('qa-q77-owner@example.test');await p.getByLabel('Password',{exact:true}).fill(L.PW);await p.getByLabel('Confirm password',{exact:true}).fill(L.PW);await p.getByRole('button',{name:'Create account',exact:true}).click();await p.waitForTimeout(8000);console.log((await L.body(p)).slice(0,400));await b.close();})();

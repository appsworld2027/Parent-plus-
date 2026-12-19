const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await p.goto(L.BASE+'/');await p.getByRole('button',{name:'Create an account'}).click();await p.getByRole('textbox',{name:'Email address'}).fill('qa-q115-coach@example.test');await p.getByLabel('Password',{exact:true}).fill(L.PW);await p.getByLabel('Confirm password',{exact:true}).fill(L.PW);await p.getByRole('button',{name:'Create account',exact:true}).click();
for(const t of [15,45,80]){await p.waitForTimeout(t===15?15000:t===45?30000:35000);console.log('t+'+t+'s',(await L.body(p)).slice(0,420));}
await L.shot(p,'Q115-SIGNUP-HANG','t80s');console.log(JSON.stringify(w));await b.close();})().catch(e=>{console.error(e.message)});

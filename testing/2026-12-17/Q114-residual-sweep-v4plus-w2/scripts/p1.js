const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await p.goto(L.BASE+'/');await p.getByText('Sign up as a Parent').click();await p.waitForTimeout(1500);
await p.getByRole('textbox',{name:'Email address'}).fill('qa-q114-parent@example.test');await p.getByLabel('Password',{exact:true}).fill(L.PW);await p.getByLabel('Confirm password',{exact:true}).fill(L.PW);
await p.getByRole('button',{name:'Create account',exact:true}).click();await p.waitForTimeout(25000);
console.log('AFTER SIGNUP:',await L.alerts(p),'|',(await L.body(p)).slice(0,1500));await L.btns(p);await L.shot(p,'PAR','signup');
console.log(JSON.stringify(w));await b.close();})().catch(e=>{console.error(e.message)});

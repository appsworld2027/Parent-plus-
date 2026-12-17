const L=require('./lib');const role=process.argv[2];(async()=>{const {b,c,p}=await L.ctx();await p.goto(L.BASE,{waitUntil:'networkidle'});
if(role==='parent'){await p.getByText('Sign up as a Parent').first().click();await p.waitForTimeout(1500);}
else {await p.getByText('Create an account').first().click();await p.waitForTimeout(1000);}
await p.getByLabel('Email address').fill('qa-q93-'+role+'@example.test');await p.getByLabel('Password',{exact:true}).fill(L.PW);await p.getByLabel('Confirm password').fill(L.PW);
console.log(await p.evaluate(()=>document.body.innerText.slice(0,500)));
await p.getByRole('button',{name:'Create account'}).click();await p.waitForTimeout(5000);
const d=await L.dump(p);console.log(d.url,d.text.slice(0,700));console.log(d.ctl.join('\n'));await p.screenshot({path:L.EV+'su-'+role+'.png'});
await b.close()})()

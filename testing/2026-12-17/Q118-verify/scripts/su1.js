const L=require('./lib');(async()=>{const {b,p}=await L.ctx();
await p.goto(L.BASE,{waitUntil:'networkidle'});console.log('SIGNIN:',await L.body(p,600));
await p.getByText('Create an account').first().click();await p.waitForTimeout(1000);
console.log('SIGNUP:',await L.body(p,600));
await p.getByLabel('Email address').fill('qa-q118-coach@example.test');await p.getByLabel('Password',{exact:true}).fill(L.PW);await p.getByLabel('Confirm password').fill(L.PW+'x');
await p.getByRole('button',{name:'Create account'}).click();await p.waitForTimeout(1500);console.log('MISMATCH:',(await L.body(p,900)));
await p.getByLabel('Confirm password').fill(L.PW);await p.getByRole('button',{name:'Create account'}).click();await p.waitForTimeout(7000);
console.log('ONBOARD:',await L.body(p,1200));await p.screenshot({path:L.EV+'su1-onboard.png'});
await b.close()})()

const L=require('./lib');(async()=>{const {b,p}=await L.ctx();
await p.goto(L.BASE,{waitUntil:'networkidle'});
await p.getByLabel('Email address').fill('qa-q118-coach@example.test');await p.getByLabel('Password',{exact:true}).fill(L.PW);
const t0=Date.now();await p.getByRole('button',{name:'Sign in',exact:true}).click();
await p.waitForTimeout(4000);console.log('PENDING 4s:',(await L.body(p,300)).replace(/\n/g,' | '));
for(let i=0;i<30;i++){await p.waitForTimeout(2000);if(await p.getByRole('button',{name:'Create my workspace'}).isVisible().catch(()=>false)||await p.getByRole('button',{name:'Menu',exact:true}).isVisible().catch(()=>false))break;}
console.log('signin ms',Date.now()-t0);
console.log('ONBOARD:',await L.body(p,1500));await p.screenshot({path:L.EV+'c1-onboard.png',fullPage:true});
if(await p.getByRole('button',{name:'Create my workspace'}).isVisible().catch(()=>false)){
 await p.getByRole('button',{name:'Create my workspace'}).click();await p.waitForTimeout(1200);console.log('EMPTY:',(await L.body(p,500)).split('\n').filter(l=>/name/i.test(l)).join('|'));
 await p.getByRole('textbox',{name:'Your name'}).fill('Meena Rao');await p.getByRole('radio',{name:'F'}).click();await p.getByRole('checkbox',{name:'Drawing'}).click();await p.waitForTimeout(500);
 await p.getByRole('button',{name:'Create my workspace'}).click();await p.waitForTimeout(9000);}
console.log('TODAY:',await L.body(p,3500));await p.screenshot({path:L.EV+'c1-today.png',fullPage:true});
await b.close()})()

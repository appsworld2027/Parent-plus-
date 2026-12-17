const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();await p.goto(L.BASE+'/');await p.waitForTimeout(2500);
await p.getByRole('textbox',{name:'Email address'}).fill('qa-q77-solo@example.test');await p.getByLabel('Password',{exact:true}).fill(L.PW);await p.getByRole('button',{name:'Sign in',exact:true}).click();
for(const s of [2,8,20]){await p.waitForTimeout(s===2?2000:s===8?6000:12000);const t=await L.body(p);console.log(s+'s',t.slice(0,420));await L.shot(p,'Q77-J8-00c','signin-wait-'+s+'s');}
await b.close();})();

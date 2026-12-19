const L=require('./lib');
(async()=>{const b=await L.launch();const p=await (await L.ctx(b)).newPage();const w=L.watch(p);
await p.goto(L.BASE+'/');await p.getByRole('textbox',{name:'Email address'}).fill('qa-q123-new1@example.test');await p.getByLabel('Password',{exact:true}).fill(L.PW);await p.getByRole('button',{name:'Sign in',exact:true}).click();
for(const ms of [1500,4000,8000,15000]){await p.waitForTimeout(ms);console.log(ms,(await L.body(p)).slice(0,500));}
await L.shot(p,'Q123-FS-15','signin-existing-new1');console.log(JSON.stringify(w));await b.close()})();

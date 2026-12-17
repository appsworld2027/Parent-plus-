const L=require('./lib');
(async()=>{const b=await L.launch();const p=await (await L.ctx(b)).newPage();const w=L.watch(p);
await p.goto(L.BASE+'/');await p.getByRole('textbox',{name:'Email address'}).fill('qa-q123-coach1@example.test');await p.getByLabel('Password',{exact:true}).fill(L.PW);await p.getByRole('button',{name:'Sign in',exact:true}).click();
await p.waitForTimeout(6000);console.log((await L.body(p)).slice(0,700));await L.shot(p,'Q123-FS-17','resume-onboarding');
console.log(JSON.stringify(w));await b.close()})();

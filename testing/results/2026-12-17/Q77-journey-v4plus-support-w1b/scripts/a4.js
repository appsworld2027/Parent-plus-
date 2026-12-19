const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
const t0=Date.now();p.on('response',r=>{if(r.url().includes('supabase.co'))console.log(Math.round((Date.now()-t0)/1000)+'s',r.request().method(),r.status(),r.url().split('supabase.co')[1].slice(0,60))});
p.on('requestfailed',r=>console.log('RF',r.url().slice(0,80),r.failure()?.errorText));
await p.goto(L.BASE+'/');console.log('loaded',Date.now()-t0);
await p.getByRole('textbox',{name:'Email address'}).fill('qa-q77-owner@example.test');await p.getByLabel('Password',{exact:true}).fill(L.PW);await p.getByRole('button',{name:'Sign in',exact:true}).click();
for(let i=0;i<30;i++){await p.waitForTimeout(3000);if(await p.getByRole('tab',{name:/Today/}).count()||await p.getByLabel('Your name',{exact:true}).count()){console.log('in',Date.now()-t0);break;}}
console.log((await L.body(p)).slice(0,600));await c.storageState({path:'/tmp/claude-0/s/934626150196/scratchpad/q77-st-owner.json'});await b.close();})();

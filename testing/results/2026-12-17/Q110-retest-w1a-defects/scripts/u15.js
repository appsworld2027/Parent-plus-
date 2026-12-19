const L=require('./lib');const full=async p=>(await p.locator('body').innerText()).replace(/\n+/g,' | ');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await p.goto(L.BASE+'/');await p.getByRole('textbox',{name:'Email address'}).fill('qa-q110-newcoach@example.test').catch(async()=>{});
console.log((await full(p)).slice(0,500));
await p.getByRole('button',{name:'Sign in',exact:true}).waitFor({timeout:20000}).catch(()=>{});
await p.getByLabel('Password',{exact:true}).fill(L.PW);await p.getByRole('button',{name:'Sign in',exact:true}).click();await p.waitForTimeout(9000);
const t=await full(p);console.log('AFTER SIGNIN',t.slice(0,900));await L.shot(p,'Q110-u15','after-signin');console.log(JSON.stringify(w));await b.close();})().catch(e=>console.log('ERR',e.message.slice(0,300)));

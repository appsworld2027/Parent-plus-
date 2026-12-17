const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
const reqs=[];p.on('response',r=>{if(r.url().includes('supabase.co/auth'))reqs.push(r.status()+' '+r.url().split('supabase.co')[1].slice(0,40))});
await p.goto(L.BASE+'/');await p.getByRole('button',{name:'Create an account'}).click();
await p.getByRole('textbox',{name:'Email address'}).fill('qa-q68-coach@example.test');
await p.getByLabel('Password',{exact:true}).fill(L.PW);await p.getByLabel('Confirm password',{exact:true}).fill(L.PW);
await p.getByRole('button',{name:'Create account',exact:true}).click();await p.waitForTimeout(6000);
console.log(reqs.join('\n'));console.log('AFTER',await L.body(p));await L.shot(p,'explore','after-signup');
await c.storageState({path:'/tmp/claude-0/s/934626150196/scratchpad/q68-coach-state.json'});await b.close();})();

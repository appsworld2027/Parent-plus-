const L=require('./lib');
(async()=>{const b=await L.launch();
// A: offline sign-in
let c=await L.ctx(b);let p=await c.newPage();await p.goto(L.BASE+'/');await p.waitForTimeout(3000);
await p.getByRole('textbox',{name:'Email address'}).fill('qa-q82-coach@example.test');await p.getByLabel('Password',{exact:true}).fill(L.PW);
await c.setOffline(true);let t0=Date.now();await p.getByRole('button',{name:'Sign in',exact:true}).click();
let msg='';for(let i=0;i<40;i++){await p.waitForTimeout(500);msg=await L.alerts(p);if(msg)break;}
console.log('OFFLINE signin msg after',Date.now()-t0,'ms:',msg);await L.shot(p,'NF19-pre','offline-signin');
const dis=await p.getByRole('button',{name:'Sign in',exact:true}).isDisabled().catch(()=>null);console.log('btn disabled after',dis);
await c.setOffline(false);
// B: double-click sign-up against failing backend, count auth requests
let c2=await L.ctx(b);let q=await c2.newPage();const calls=[];q.on('request',r=>{if(r.url().includes('/auth/v1/signup'))calls.push(Date.now())});
let resp=[];q.on('response',r=>{if(r.url().includes('/auth/v1/signup'))resp.push(r.status()+'@'+Date.now())});
await q.goto(L.BASE+'/');await q.getByRole('button',{name:'Create an account'}).click();
await q.getByRole('textbox',{name:'Email address'}).fill('qa-q82-dbl@example.test');await q.getByLabel('Password',{exact:true}).fill(L.PW);await q.getByLabel('Confirm password',{exact:true}).fill(L.PW);
const btn=q.getByRole('button',{name:'Create account',exact:true});t0=Date.now();
await btn.dblclick();await q.waitForTimeout(1500);
console.log('after dblclick, btn label/disabled:',await btn.isDisabled().catch(()=>'gone'),'|',(await L.body(q)).slice(0,200));await L.shot(q,'NF22-pre','signup-pending');
let m2='';for(let i=0;i<150;i++){await q.waitForTimeout(500);m2=await L.alerts(q);if(m2)break;}
console.log('signup requests',calls.length,'responses',resp,'error after',Date.now()-t0,'ms',m2);await L.shot(q,'NF20-pre','signup-error');
// reload mid-flow
await q.reload();await q.waitForTimeout(3000);console.log('after reload',(await L.body(q)).slice(0,160));
await b.close();})();

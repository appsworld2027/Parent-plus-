const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await p.goto(L.BASE+'/');await p.waitForTimeout(2500);
await p.getByRole('textbox',{name:'Email address'}).fill('qa-q124-coach@example.test');await p.getByLabel('Password',{exact:true}).fill(L.PW);
await c.setOffline(true);
let t=Date.now();await p.getByRole('button',{name:'Sign in',exact:true}).click();
for(const s of [1,4,10,20]){await p.waitForTimeout((s-(Date.now()-t)/1000)*1000>0?(s*1000-(Date.now()-t)):0);console.log('E1 offline signin @',s,'s:',(await L.body(p)).slice(0,420));await L.shot(p,'e1','offline-'+s);}
console.log('alerts',await L.alerts(p));
await c.setOffline(false);await p.waitForTimeout(500);
const btn=p.getByRole('button',{name:/Sign in|Try again|Retry/}).first();console.log('buttons now',await btn.innerText());
await btn.click().catch(e=>console.log('click err',e.message.slice(0,80)));await p.waitForTimeout(9000);
console.log('E1 after back online',(await L.body(p)).slice(0,300));await L.shot(p,'e1','online');
await b.close();})();

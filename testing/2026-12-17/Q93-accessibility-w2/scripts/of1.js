const L=require('./lib');(async()=>{const {b,c,p}=await L.ctx();await L.login(p,'qa-q93-coach@example.test',500);
const t0=Date.now();let gone=null;for(let i=0;i<40;i++){const n=await p.getByRole('button',{name:'Dismiss notification'}).count();if(!n){gone=Date.now()-t0;break}await p.waitForTimeout(500)}console.log('sign-in toast lifetime ms (since +0.5s)',gone);
console.log('toast live attrs',await p.evaluate(()=>[...document.querySelectorAll('[role=alert],[role=status],[aria-live]')].map(e=>e.getAttribute('role')+'/'+e.getAttribute('aria-live')+':'+e.innerText.slice(0,60).replace(/\n/g,' '))));
await p.getByRole('tab',{name:'Students'}).click();await p.waitForTimeout(3000);
await c.setOffline(true);
await p.getByRole('button',{name:'Refresh roster'}).click();await p.waitForTimeout(8000);
let d=await L.dump(p);console.log('OFFLINE refresh roster ->',d.text.replace(/\n+/g,' | ').slice(60,420));console.log('alerts',await p.evaluate(()=>[...document.querySelectorAll('[role=alert],[role=status],[aria-live]')].map(e=>e.getAttribute('role')+'/'+e.getAttribute('aria-live')+':'+e.innerText.slice(0,100).replace(/\n/g,' '))));
await p.screenshot({path:L.EV+'NF-offline-students.png'});
await p.getByRole('tab',{name:'Fees'}).click();await p.waitForTimeout(5000);d=await L.dump(p);console.log('OFFLINE fees ->',d.text.replace(/\n+/g,' | ').slice(60,360));
await p.getByRole('button',{name:'Refresh fees'}).click().catch(()=>{});await p.waitForTimeout(8000);console.log('OFFLINE refresh fees ->',(await L.dump(p)).text.replace(/\n+/g,' | ').slice(60,460));
await c.setOffline(false);await p.waitForTimeout(500);
await p.getByRole('button',{name:'Refresh fees'}).click().catch(()=>{});await p.waitForTimeout(6000);console.log('ONLINE again ->',(await L.dump(p)).text.replace(/\n+/g,' | ').slice(60,360));
await b.close()})()

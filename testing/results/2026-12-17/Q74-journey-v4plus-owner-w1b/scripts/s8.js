const L=require('./lib');
(async()=>{const b=await L.launch();const {c,p,w}=await L.sess(b,'qa-q74-owner@example.test');
const log=[];const t0=Date.now();
p.on('response',async r=>{const u=r.url();if(u.includes('/rest/v1/rpc/'))log.push(((Date.now()-t0)/1000).toFixed(1)+' '+u.split('/rpc/')[1]+' '+r.status())});
p.on('requestfailed',r=>log.push(((Date.now()-t0)/1000).toFixed(1)+' FAILED '+r.url().split('/rpc/')[1]+' '+r.failure()?.errorText));
await L.menu(p,'Quick start');
await p.getByLabel('Class name').fill('Skating Advanced 7 PM');await p.getByLabel(/Start time today/).fill('22:00');
const names=['Neel','Zoya','Advik','Myra','Krish','Ira','Yash','Navya','Dev','Pari'];
await p.getByLabel('First names, one per line').fill(names.join('\n'));
await p.getByRole('button',{name:'Create my class'}).click();
for(let i=0;i<50;i++){await p.waitForTimeout(2000);const t=await L.body(p);if(!/Setting up/.test(t))break;}
console.log(log.join('\n'));console.log((await L.body(p)).slice(0,500));await L.shot(p,'dbg','qs2');await b.close();})().catch(e=>{console.error(e.message)});

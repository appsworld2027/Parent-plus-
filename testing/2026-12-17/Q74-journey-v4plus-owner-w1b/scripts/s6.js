const L=require('./lib');
(async()=>{const b=await L.launch();const {c,p,w}=await L.sess(b,'qa-q74-owner@example.test');
await L.menu(p,'Quick start');
await p.getByLabel('Class name').fill('Skating Beginners 6 PM');await p.getByLabel(/Start time today/).fill('21:00');
const names=['Aarav','Meera','Kabir','Diya','Rohan','Isha','Vivaan','Anaya','Arjun','Saanvi','Reyansh','Tara'];
await p.getByLabel('First names, one per line').fill(names.join('\n'));
await p.getByRole('button',{name:'Create my class'}).click();await p.waitForTimeout(7000);
await L.dumpAll(p,'AFTER');await L.shot(p,'Q74-setup','after-quickstart');console.log(JSON.stringify(w));await b.close();})().catch(e=>{console.error(e.message)});

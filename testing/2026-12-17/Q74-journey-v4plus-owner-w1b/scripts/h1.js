const L=require('./lib2');
(async()=>{const b=await L.launch();const {c,p,w}=await L.sess(b,'qa-q74-owner@example.test');
await L.click(p,'Schedule a class',6000);
await L.dumpAll(p,'SCHED');await L.shot(p,'Q74-J5','schedule-form');
await p.getByRole('button',{name:'Go back'}).click().catch(()=>{});await p.waitForTimeout(3000);
await L.menu(p,'Batches');await L.dumpAll(p,'BATCHES');await L.shot(p,'Q74-J5','batches');
console.log(JSON.stringify(w));await b.close();})().catch(e=>{console.error(e.message)});

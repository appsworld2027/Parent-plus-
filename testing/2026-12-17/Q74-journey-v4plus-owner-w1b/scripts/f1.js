const L=require('./lib');
(async()=>{const b=await L.launch();const {c,p,w}=await L.sess(b,'qa-q74-owner@example.test');
await p.waitForTimeout(3000);const t0=Date.now();
await p.getByRole('button',{name:'Write feedback for parents'}).click();await p.waitForTimeout(5000);
await p.waitForTimeout(15000);console.log('secs',(Date.now()-t0)/1000);await L.dumpAll(p,'POST');await L.shot(p,'Q74-J4','post-update');console.log(JSON.stringify(w));await b.close();})().catch(e=>{console.error(e.message)});

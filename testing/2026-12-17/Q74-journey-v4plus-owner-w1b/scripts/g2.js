const L=require('./lib2');
(async()=>{const b=await L.launch();const {c,p,w}=await L.sess(b,'qa-q74-owner@example.test');
await L.click(p,'A little look at your coaching world',7000);
await L.click(p,'Explore possibilities',7000);
await L.dumpAll(p,'SIM');await L.shot(p,'Q74-J5','sim-empty');console.log(JSON.stringify(w));await b.close();})().catch(e=>{console.error(e.message)});

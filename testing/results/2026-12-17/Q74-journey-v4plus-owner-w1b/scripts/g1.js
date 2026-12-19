const L=require('./lib2');
(async()=>{const b=await L.launch();const {c,p,w}=await L.sess(b,'qa-q74-owner@example.test');
await L.click(p,'A little look at your coaching world',7000);
await L.dumpAll(p,'INSIGHTS');await L.shot(p,'Q74-J5','insights');console.log(JSON.stringify(w));await b.close();})().catch(e=>{console.error(e.message)});

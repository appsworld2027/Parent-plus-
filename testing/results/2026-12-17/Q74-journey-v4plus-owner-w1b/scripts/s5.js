const L=require('./lib');
(async()=>{const b=await L.launch();const {c,p,w}=await L.sess(b,'qa-q74-owner@example.test');
await L.menu(p,'Quick start');
await L.dumpAll(p,'QS');await L.shot(p,'Q74-setup','quickstart');console.log(JSON.stringify(w));await b.close();})().catch(e=>{console.error(e.message)});

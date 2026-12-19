const L=require('./lib');
(async()=>{const b=await L.launch();const {c,p,w}=await L.sess(b,'qa-q124-coach@example.test');
await p.waitForTimeout(3000);
await L.goTab(p,'Schedule');console.log('SCHED',await L.body(p));await L.shot(p,'s11','schedule');await L.btns(p);
await b.close();})();

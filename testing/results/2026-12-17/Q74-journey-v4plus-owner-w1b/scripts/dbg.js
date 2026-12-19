const L=require('./lib2');
(async()=>{const b=await L.launch();const {c,p,w}=await L.sess(b,'qa-q74-owner@example.test');
for(let i=0;i<20;i++){await p.waitForTimeout(4000);const t=await L.body(p);if(/Parent connections/.test(t))break;}
await L.btns(p);await L.shot(p,'dbg','today3');console.log(JSON.stringify(w));await b.close();})();

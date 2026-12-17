const L=require('./lib');
(async()=>{const b=await L.launch();const {c,p,w}=await L.sess(b,'qa-q124-coach@example.test');
await p.waitForTimeout(4000);
let t=await L.body(p);console.log('TODAY has Sketching?',/Sketching/.test(t));console.log(t.slice(0,1500));await L.shot(p,'s15','today');
await L.goTab(p,'Schedule');t=await L.body(p);console.log('SCHED has Sketching?',/Sketching/.test(t));console.log(t.split('Weekly rhythm')[1].slice(0,500));await L.shot(p,'s15','sched');
await L.goTab(p,'Students');t=await L.body(p);console.log('STUD has Sketching?',/Sketching/.test(t));
await b.close();})();

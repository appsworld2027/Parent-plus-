const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,'qa-q70-owner@example.test');await p.waitForTimeout(3000);
for(const [n,bs] of [['Aarav Q70',['Maths Grade 6']],['Diya Q70',['Maths Grade 6']],['Kabir Q70',['Maths Grade 6']],['Isha Q70',['Drawing Evening']],['Rohan Q70',['Drawing Evening']]]){await L.addStudent(p,n,bs);console.log(n,(await L.body(p)).slice(0,300));}
await L.shot(p,'e5','students');console.log(w);
await b.close();})();

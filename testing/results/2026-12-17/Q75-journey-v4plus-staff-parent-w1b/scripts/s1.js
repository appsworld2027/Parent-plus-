const L=require('./lib');
(async()=>{const b=await L.launch();
for(const [em,nm,sub] of [['owner','QA Q75 Owner','Drawing'],['coach','QA Q75 Coach','Drawing'],['admin','QA Q75 Admin','Drawing'],['tutor','QA Q75 Tutor','Drawing']]){
const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,`qa-q75-${em}@example.test`);
console.log(em,(await L.body(p)).slice(0,300));
if(em==='owner'||em==='tutor'){await L.onboard(p,nm,em==='owner'?'QA Q75 Academy':'QA Q75 Tutor Studio',sub);}
console.log(em,'AFTER',(await L.body(p)).slice(0,500));await L.shot(p,'setup',em);await c.close();}
await b.close();})().catch(e=>console.error(e.message));

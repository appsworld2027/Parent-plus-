const L=require('./lib');
(async()=>{const b=await L.launch();
for(const [n,acad] of [['owner','QA Q77 Academy'],['solo','QA Q77 Solo Studio'],['other','QA Q77 Other Studio']]){
 const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
 try{await L.newCoach(p,`qa-q77-${n}@example.test`,'QA Q77 '+n,acad);}catch(e){console.log(n,'newCoach err',e.message.slice(0,200));}
 console.log(n,(await L.body(p)).slice(0,500));console.log(JSON.stringify(w));await L.shot(p,'Q77-setup-'+n,'today');await c.close();}
await b.close();})().catch(e=>console.error(e.message));

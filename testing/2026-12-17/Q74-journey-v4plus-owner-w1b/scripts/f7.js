const L=require('./lib2');
(async()=>{const b=await L.launch();const {c,p,w}=await L.postStudio(b);
await p.getByRole('button',{name:'Open draft observation'}).click();await p.waitForTimeout(5000);
await L.dumpAll(p,'OPEN');await L.shot(p,'Q74-J4','open-draft');console.log(JSON.stringify(w));await b.close();})().catch(e=>{console.error(e.message)});

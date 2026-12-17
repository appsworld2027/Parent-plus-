const L=require('./lib2');
(async()=>{const b=await L.launch();const {c,p,w}=await L.postStudio(b,'qa-q75-owner@example.test');
let t=await L.body(p);const i=t.indexOf('Workspace history');console.log('HIST',t.slice(i,i+300));
await p.getByRole('button',{name:'Open draft observation'}).first().click();await p.waitForTimeout(5000);
t=await L.body(p);console.log('OPEN',t.slice(0,1600));await L.btns(p);
await b.close();})().catch(e=>console.error(e.message));

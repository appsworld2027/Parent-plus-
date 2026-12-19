const L=require('./lib2');
(async()=>{const b=await L.launch();const {c,p,w}=await L.postStudio(b);
await p.getByRole('button',{name:'Open draft observation'}).click();await p.waitForTimeout(4000);
await p.getByRole('button',{name:'Save',exact:true}).click();await p.waitForTimeout(8000);
const t=await L.body(p);console.log(t.slice(0,t.indexOf('Start a new update')).slice(-900));
await L.btns(p);await L.shot(p,'Q74-J4','after-save');console.log(JSON.stringify(w));await b.close();})().catch(e=>{console.error(e.message)});

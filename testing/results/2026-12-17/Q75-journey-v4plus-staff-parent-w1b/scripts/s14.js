const L=require('./lib2');
(async()=>{const b=await L.launch();const {c,p,w}=await L.postStudio(b,'qa-q75-owner@example.test');
await L.studioDraft(p,'Drawing batch','Meera','Meera drew a bold tree with steady lines today.','line control');
let t=await L.body(p);console.log('PREP',t.slice(t.indexOf('Feedback draft')).slice(0,1800));await L.btns(p);await L.shot(p,'PA4','prepared');
await p.getByRole('button',{name:/^Review before sharing/}).click();await p.waitForTimeout(3000);
t=await L.body(p);console.log('AFTER',t.slice(t.indexOf('Feedback draft')).slice(0,1200));
console.log(JSON.stringify(w));await b.close();})().catch(e=>console.error(e.message));

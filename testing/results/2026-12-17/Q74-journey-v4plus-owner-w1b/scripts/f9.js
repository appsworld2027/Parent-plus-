const L=require('./lib2');
(async()=>{const b=await L.launch();const {c,p,w}=await L.postStudio(b);
await p.getByRole('button',{name:'Open recorded observation'}).first().click();await p.waitForTimeout(5000);
await L.btns(p);
const hasShare=await p.getByRole('button',{name:'Review and share to Parent'}).count();console.log('hasShare',hasShare);
if(hasShare){await p.getByRole('button',{name:'Review and share to Parent'}).click();await p.waitForTimeout(6000);
let t=await L.body(p);console.log('REV',t.slice(0,t.indexOf('Start a new update')).slice(-1800));await L.btns(p);await L.shot(p,'Q74-J4','share-review');}
console.log(JSON.stringify(w));await b.close();})().catch(e=>{console.error(e.message)});

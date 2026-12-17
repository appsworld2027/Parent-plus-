const L=require('./lib2');
(async()=>{const b=await L.launch();const {c,p,w}=await L.sess(b,'qa-q74-owner@example.test');
await L.click(p,'Schedule a class',6000);
await p.getByRole('button',{name:'More class settings'}).click();await p.waitForTimeout(1500);
const t=await L.body(p);console.log('MORE',t.slice(t.indexOf('More class settings')-50,t.indexOf('Save class')+50));await L.btns(p);await L.shot(p,'Q74-J5','schedule-more');
await p.getByRole('tab',{name:/Fees/}).click();await p.waitForTimeout(8000);await L.dumpAll(p,'FEES');await L.shot(p,'Q74-J5','fees');
console.log(JSON.stringify(w));await b.close();})().catch(e=>{console.error(e.message)});

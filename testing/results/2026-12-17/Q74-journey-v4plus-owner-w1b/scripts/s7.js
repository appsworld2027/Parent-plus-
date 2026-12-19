const L=require('./lib');
(async()=>{const b=await L.launch();const {c,p,w}=await L.sess(b,'qa-q74-owner@example.test');
await L.menu(p,'Quick start');
await p.getByLabel('Class name').fill('Skating Advanced 7 PM');await p.getByLabel(/Start time today/).fill('22:00');
const names=['Neel','Zoya','Advik','Myra','Krish','Ira','Yash','Navya','Dev','Pari'];
await p.getByLabel('First names, one per line').fill(names.join('\n'));
const t0=Date.now();await p.getByRole('button',{name:'Create my class'}).click();
let done=false;for(let i=0;i<40;i++){await p.waitForTimeout(2000);const t=await L.body(p);if(!/Setting up/.test(t)){done=true;break;}}
console.log('secs',(Date.now()-t0)/1000,done);
await L.dumpAll(p,'AFTER');await L.shot(p,'Q74-setup','after-quickstart2');console.log(JSON.stringify(w));await b.close();})().catch(e=>{console.error(e.message)});

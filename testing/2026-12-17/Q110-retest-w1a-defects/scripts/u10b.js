const L=require('./lib');const full=async p=>(await p.locator('body').innerText()).replace(/\n+/g,' | ');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const net=[];
p.on('response',async r=>{if(/send_parent_signal/.test(r.url()))net.push(r.status());});
await L.parentIn(p,'qa-q110-parenta@example.test');await p.getByRole('button',{name:'Running late'}).first().waitFor({timeout:60000});await p.waitForTimeout(2000);
await p.getByRole('button',{name:'Running late'}).nth(0).click();await p.waitForTimeout(3500);
const t=await full(p);const i=t.indexOf('Today’s class');console.log('NET',net);console.log(t.slice(i,i+420));await L.shot(p,'Q110-6318','first-card-after-tap');
const al=await p.getByRole('alert').allInnerTexts();console.log('alerts',al);await b.close();})().catch(e=>console.log('ERR',e.message.slice(0,200)));

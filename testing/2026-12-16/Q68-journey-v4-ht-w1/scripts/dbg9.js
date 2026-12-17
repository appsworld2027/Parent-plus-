const L=require('./lib');
(async()=>{const b=await L.launchMic();let c=await L.ctx(b,{permissions:['microphone']});let p=await c.newPage();
p.on('response',r=>{if(/functions|storage/.test(r.url()))console.log(r.status(),r.request().method(),r.url().split('supabase.co')[1].slice(0,80))});
await L.signin(p,'qa-q68-coach@example.test');await p.waitForTimeout(6000);
await p.getByRole('button',{name:'Speak feedback'}).first().click();await p.waitForTimeout(2000);
await p.getByRole('button',{name:'Start recording'}).click();await p.waitForTimeout(4000);console.log('REC',await L.body(p));await L.btns(p);
await p.getByRole('button',{name:/Stop/}).click().catch(e=>console.log('nostop'));await p.waitForTimeout(15000);console.log('AFTER',await L.body(p));await L.btns(p);await L.shot(p,'dbg','voice2');
await b.close();})();

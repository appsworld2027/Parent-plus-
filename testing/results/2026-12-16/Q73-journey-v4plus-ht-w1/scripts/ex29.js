const L=require('./lib');const full=async p=>(await p.locator('body').innerText()).replace(/\n+/g,' | ');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,'qa-q73-coach@example.test');await p.waitForTimeout(3500);
await L.menu(p,'Trials');let t=await full(p);console.log('TRIALS',t.slice(t.indexOf('Trials'),t.indexOf('Trials')+900));await L.shot(p,'Q73-ex','trials');
await L.menu(p,'Settings and account');t=await full(p);console.log('SETTINGS',t.slice(0,1800));await L.btns(p);await L.shot(p,'Q73-ex','settings');await b.close();})().catch(e=>console.log(e.message));

const L=require('./lib');const full=async p=>(await p.locator('body').innerText()).replace(/\n+/g,' | ');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,'qa-q73-coach@example.test');await p.waitForTimeout(3500);
await L.menu(p,'Settings and account');await p.getByRole('button',{name:'Made for you to share',exact:true}).click();await p.waitForTimeout(3500);
const r=await p.getByText('हिन्दी',{exact:true}).first();console.log(await r.evaluate(e=>e.outerHTML.slice(0,200)+' PARENT '+e.parentElement.outerHTML.slice(0,300)));
const before=await full(p);
await r.click();await p.waitForTimeout(2000);const after=await full(p);
const g=t=>t.slice(t.indexOf('Language'),t.indexOf('Language')+600).replace(/[a-f0-9]{64}/,'[token]');console.log('B',g(before));console.log('A',g(after));await L.shot(p,'Q73-J6-19R','hindi');await b.close();})().catch(e=>console.log(e.message.slice(0,200)));

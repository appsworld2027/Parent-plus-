const L=require('./lib');const full=async p=>(await p.locator('body').innerText()).replace(/\n+/g,' | ');
const settle=async p=>{for(let i=0;i<20;i++){const t=await full(p);if(!/Finding your next class/.test(t)&&t.length>500)return t;await p.waitForTimeout(1500);}return await full(p);};
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,'qa-q73-coach@example.test');await settle(p);
await p.getByRole('button',{name:/A month of .* awaits$/}).first().click();await p.waitForTimeout(3000);
await p.getByRole('button',{name:'Approve my roadmap'}).click();await p.waitForTimeout(3500);
let t=await full(p);console.log('AFTER',t.slice(t.indexOf('☰')+2,t.indexOf('☰')+900));await L.shot(p,'Q73-ex','roadmap-approved');
await p.getByRole('button',{name:/Open plan for/}).click();await p.waitForTimeout(3500);t=await full(p);console.log('PLAN',t.slice(t.indexOf('☰')+2,t.indexOf('☰')+2200));await L.btns(p);await L.shot(p,'Q73-ex','plan');console.log(JSON.stringify(w));
await b.close();})().catch(e=>console.log(e.message.slice(0,200)));

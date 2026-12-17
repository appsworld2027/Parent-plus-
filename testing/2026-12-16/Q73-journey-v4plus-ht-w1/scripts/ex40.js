const L=require('./lib');const full=async p=>(await p.locator('body').innerText()).replace(/\n+/g,' | ');
const settle=async p=>{for(let i=0;i<20;i++){const t=await full(p);if(!/Finding your next class/.test(t)&&t.length>500)return t;await p.waitForTimeout(1500);}return await full(p);};
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,'qa-q73-coach@example.test');await settle(p);
await p.getByRole('button',{name:/A month of .* awaits$/,exact:false}).first().click().catch(e=>console.log('noroadmap'));await p.waitForTimeout(3000);
let t=await full(p);console.log('ROADMAP',t.slice(t.indexOf('☰')+2,t.indexOf('☰')+1800));await L.btns(p);await L.shot(p,'Q73-ex','roadmap');
await b.close();})().catch(e=>console.log(e.message.slice(0,200)));

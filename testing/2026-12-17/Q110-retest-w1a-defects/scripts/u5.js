const L=require('./lib');const full=async p=>(await p.locator('body').innerText()).replace(/\n+/g,' | ');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,'qa-q110-ownera@example.test');await p.getByRole('button',{name:/Write feedback for parents/}).waitFor({timeout:40000});
await p.getByRole('button',{name:/Write feedback for parents/}).click();const T0=Date.now();let t0='';for(let i=0;i<45;i++){await p.waitForTimeout(1000);t0=await full(p);if(!/Checking what needs you/.test(t0)&&i>2)break;}console.log('settled ms',Date.now()-T0);await p.waitForTimeout(1500);
const t=await full(p);const e=await L.shot(p,'Q110-6307','write-feedback');console.log(t.slice(0,1800));await L.btns(p);
const has=/Make progress visible/i.test(t);
L.R('QA-DEF-6307',has?'FIXED ON THIS BUILD':'STILL FAILS',`Today > Write feedback for parents (no per-coach flag set, V4+ on by default): "Make progress visible" present=${has}. Screen: ${t.slice(0,400)}`,e);
console.log(JSON.stringify(w));await b.close();})().catch(e=>console.error(e.message.slice(0,300)));

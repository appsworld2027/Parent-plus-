const L=require('./lib');const full=async p=>(await p.locator('body').innerText()).replace(/\n+/g,' | ');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const T0=Date.now();
p.on('response',r=>{if(r.status()>=400&&r.url().includes('supabase'))console.log('ERR',Date.now()-T0,r.status(),r.url().split('supabase.co')[1].slice(0,90))});
await L.parentIn(p,'qa-q110-parenta@example.test');
for(let i=0;i<12;i++){await p.waitForTimeout(5000);const t=await full(p);if(/From coaches/.test(t)&&!/Loading/.test(t.slice(0,3000))){console.log('loaded at',Date.now()-T0);break;}if(i%3==0)console.log(Date.now()-T0,t.slice(0,150));}
const t=await full(p);const i=t.indexOf('From coaches');console.log(t.slice(i,i+800));console.log('tabs',await p.getByRole('tab').allInnerTexts());await L.shot(p,'Q110-6336','parent-feedback-card');await b.close();})().catch(e=>console.log('ERR',e.message.slice(0,200)));

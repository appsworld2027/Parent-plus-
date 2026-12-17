const L=require('./lib');const full=async p=>(await p.locator('body').innerText()).replace(/\n+/g,' | ');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const T0=Date.now();
p.on('response',r=>{const u=r.url();if(u.includes('supabase.co/rest')||u.includes('functions'))console.log(Date.now()-T0,r.request().method(),r.status(),u.split('supabase.co')[1].slice(0,70))});
await L.signin(p,'qa-q110-ownera@example.test');await p.getByRole('button',{name:/Write feedback for parents/}).waitFor({timeout:40000});
console.log('--- click at',Date.now()-T0);await p.getByRole('button',{name:/Write feedback for parents/}).click();
for(let i=0;i<8;i++){await p.waitForTimeout(8000);const t=await full(p);console.log(i,Date.now()-T0,/Make progress visible/.test(t),/Refresh observations/.test(t),t.slice(100,260));if(/Make progress visible/.test(t))break;}
await L.shot(p,'Q110-6307','write-feedback-60s');await b.close();})();

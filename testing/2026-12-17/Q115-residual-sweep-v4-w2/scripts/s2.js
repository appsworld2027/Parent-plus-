const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,'qa-q115-coach@example.test');
for(let i=0;i<5;i++){await p.waitForTimeout(15000);const t=await L.body(p);console.log(i,t.slice(0,500));if(/Create my workspace|Your name|Today/.test(t))break;
 const r=p.getByRole('button',{name:'Retry'});if(await r.count())await r.first().click();}
await L.shot(p,'s2','state');console.log(JSON.stringify(w));await b.close();})().catch(e=>{console.error(e.message)});

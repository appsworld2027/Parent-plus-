const L=require('./lib');const {shot,body,alerts}=L;
(async()=>{const b=await L.launch();const cc=await L.ctx(b);const p=await cc.newPage();
const t0=Date.now();await L.signin(p,'qa-q98-coach@example.test');await L.ready(p,'Post announcement');
for(let i=0;i<10;i++){await p.waitForTimeout(6000);const n=await p.getByRole('button',{name:/Open messages from Meera/}).count();console.log(Date.now()-t0,n);if(n)break;await p.getByRole('button',{name:'Try again'}).first().click().catch(()=>{});}
if(await p.getByRole('button',{name:/Open messages from Meera/}).count()){await p.getByRole('button',{name:/Open messages from Meera/}).click();await p.waitForTimeout(6000);const t=await body(p);console.log(t.slice(500,3200));await shot(p,'g4','profile');}
await b.close();})();

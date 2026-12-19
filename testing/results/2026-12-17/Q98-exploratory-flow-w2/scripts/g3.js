const L=require('./lib');const {shot,body}=L;
(async()=>{const b=await L.launch();const cc=await L.ctx(b);const p=await cc.newPage();await L.signin(p,'qa-q98-coach@example.test');await L.ready(p,'Post announcement');
let ok=false;for(let i=0;i<8&&!ok;i++){await p.waitForTimeout(8000);ok=await p.getByRole('button',{name:/Open messages from Meera/}).count()>0;if(!ok)await p.getByRole('button',{name:'Try again'}).first().click().catch(()=>{});}
console.log('found',ok);
if(ok){await p.getByRole('button',{name:/Open messages from Meera/}).click();await p.waitForTimeout(10000);const t=await body(p);console.log(t.slice(600));await shot(p,'g3','profile');}
await b.close();})();

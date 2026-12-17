const L=require('./lib');const {shot}=L;
const full=p=>p.evaluate(()=>document.body.innerText.replace(/\n+/g,' | '));
(async()=>{const b=await L.launch();let c=await L.ctx(b);let p=await c.newPage();
await L.signin(p,'qa-q68-coach@example.test');await p.waitForTimeout(12000);await L.goTab(p,'Fees');await p.waitForTimeout(4000);
await p.getByRole('button',{name:/Open invoice for Aarav QA/}).click();await p.waitForTimeout(3500);
const btns=p.getByRole('button',{name:'View receipt'});const n=await btns.count();console.log('n',n);
for(let i=0;i<n;i++){await btns.nth(i).click();await p.waitForTimeout(1500);const t=await full(p);const s=t.indexOf('Fee receipt');console.log(i,t.slice(Math.max(0,s-60),s+420));await shot(p,'Q68-J5-15','receipt-r'+i);
 const h=p.getByRole('button',{name:'Hide receipt'});if(await h.count())await h.first().click();await p.waitForTimeout(800);}
await b.close();})();

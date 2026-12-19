const L=require('./lib');const full=async p=>(await p.locator('body').innerText()).replace(/\n+/g,' | ');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,'qa-q73-coach@example.test');await p.waitForTimeout(3500);
await p.getByRole('button',{name:'A little look at your coaching world'}).click();await p.waitForTimeout(3500);
await L.btns(p);
for(let i=0;i<3;i++){await p.getByRole('button',{name:/^(More|\+|Save more|Increase)/i}).last().click().catch(e=>console.log('noclick'));await p.waitForTimeout(800);}
const t=await full(p);console.log(t.slice(t.indexOf('Your time'),t.indexOf('Your time')+400));await L.shot(p,'Q73-ex','estimate');await b.close();})();

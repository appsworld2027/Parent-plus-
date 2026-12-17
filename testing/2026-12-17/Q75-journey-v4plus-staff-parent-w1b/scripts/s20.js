const L=require('./lib2');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,'qa-q75-owner@example.test');await p.waitForTimeout(7000);
let t=await L.body(p);console.log(t.slice(t.indexOf('Needs you')-300).slice(0,1800));
await p.getByRole('button',{name:'Menu'}).first().click();await p.waitForTimeout(1500);console.log('MENU',(await L.body(p)).slice(0,1500));
await b.close();})().catch(e=>console.error(e.message));

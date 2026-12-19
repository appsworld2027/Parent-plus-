const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await p.goto(L.BASE+'/');await p.waitForTimeout(3000);console.log('HOME',await L.body(p));
await p.getByRole('button',{name:'Create an account'}).click();await p.waitForTimeout(1000);console.log('SIGNUP',await L.body(p));
await L.shot(p,'explore','signup');await b.close();})();

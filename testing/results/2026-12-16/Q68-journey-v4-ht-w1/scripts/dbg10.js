const L=require('./lib');
(async()=>{const b=await L.launch();let c=await L.ctx(b);let p=await c.newPage();
await L.parentIn(p,'qa-q68-parenta@example.test');console.log((await L.body(p)).slice(0,300));
await p.getByRole('button',{name:'Connect a coach'}).click();await p.waitForTimeout(2500);console.log('CONNECT',await L.body(p));await L.btns(p);await L.shot(p,'dbg','pconnect');
await b.close();})();

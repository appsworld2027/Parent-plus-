const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
p.on('response',async r=>{const u=r.url();if((u.includes('/rpc/')||u.includes('/rest/v1/'))&&(r.status()>=400||r.request().method()!=='GET')&&!/list_pending|announcement|my_spaces|staff_role|get_coach|list_message|list_staff|ensure_|persona|product_events/.test(u))console.log(r.request().method(),r.status(),u.split('/v1/')[1].slice(0,60))});
await L.signin(p,`qa-q70-coach@example.test`);await p.waitForTimeout(10000);
await p.getByRole('button',{name:'Write a note for Aarav Q70'}).click();await p.waitForTimeout(4000);console.log((await L.body(p)).slice(0,1500));await L.btns(p);await L.shot(p,'e32','note');
await b.close();})();

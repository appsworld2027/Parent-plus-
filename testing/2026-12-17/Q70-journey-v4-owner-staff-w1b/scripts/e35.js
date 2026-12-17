const L=require('./lib');
(async()=>{const b=await L.launch();
for(const e of ['admin','owner']){const c=await L.ctx(b);const p=await c.newPage();
p.on('response',async r=>{const u=r.url();if((u.includes('/rpc/')||u.includes('/rest/v1/'))&&(r.status()>=400||r.request().method()!=='GET')&&!/list_pending|announcement|my_spaces|staff_role|get_coach|list_message|list_staff|ensure_|persona|product_events|staff_batch/.test(u))console.log(e,r.request().method(),r.status(),u.split('/v1/')[1].slice(0,70))});
await L.signin(p,`qa-q70-${e}@example.test`);await p.waitForTimeout(12000);await p.getByText('Post',{exact:true}).last().click();await p.waitForTimeout(8000);
await p.locator('select').first().selectOption({label:'Maths Grade 6'});await p.waitForTimeout(4000);
await p.locator('textarea[aria-label="Observation text"]').fill('Today the class worked on fractions; confident with halves. QA fictional note by '+e);
await p.getByRole('button',{name:'Save',exact:true}).click();await p.waitForTimeout(10000);const ts=await L.body(p);console.log(e,await L.alerts(p));console.log(ts.match(/Workspace history.{0,300}/)?.[0]);await L.shot(p,'e35',e);await c.close();}
await b.close();})();

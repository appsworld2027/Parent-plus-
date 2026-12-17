const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
p.on('response',async r=>{const u=r.url();if((u.includes('/rpc/')||u.includes('/rest/v1/'))&&(r.status()>=400||r.request().method()!=='GET')&&!/list_pending|announcement|my_spaces|staff_role|get_coach|list_message|list_staff|ensure_|persona|product_events|staff_batch/.test(u))console.log(r.request().method(),r.status(),u.split('/v1/')[1].slice(0,60))});
await L.signin(p,`qa-q70-coach@example.test`);await p.waitForTimeout(10000);
await p.getByRole('button',{name:'Write a note for Aarav Q70'}).click();await p.waitForTimeout(4000);
for(let i=0;i<12;i++){const o=await p.locator('select option').allInnerTexts();console.log(i*5,o);if(o.length>1)break;await p.waitForTimeout(5000);}await L.shot(p,'e33','noopts');console.log((await L.body(p)).slice(250,500));
await p.locator('select').first().selectOption({label:'Maths Grade 6'},{timeout:5000}).catch(e=>console.log('NOSEL'));await p.waitForTimeout(3000);console.log((await L.body(p)).slice(300,900));await L.btns(p);
await b.close();})();

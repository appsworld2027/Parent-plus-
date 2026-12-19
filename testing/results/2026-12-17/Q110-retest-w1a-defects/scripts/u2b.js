const L=require('./lib');const full=async p=>(await p.locator('body').innerText()).replace(/\n+/g,' | ');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
p.on('response',async r=>{const u=r.url();if(/coach_persona/.test(u)){console.log(r.request().method(),u.split('supabase.co')[1].slice(0,80),r.status(),(r.request().postData()||'').slice(0,200),(await r.text().catch(()=>'')).slice(0,150));}});
await L.signin(p,'qa-q110-ownera@example.test');await p.getByRole('button',{name:/A little look/}).waitFor({timeout:40000});
await L.menu(p,'Settings and account');await p.getByRole('button',{name:'Your personal style',exact:true}).click();await p.waitForTimeout(3000);
console.log((await full(p)).slice(0,600));
await p.getByRole('button',{name:'Return to original V4 look'}).click();await p.waitForTimeout(3000);
console.log((await full(p)).slice(0,700));await L.shot(p,'Q110-6313','settings-after-click');await b.close();})();

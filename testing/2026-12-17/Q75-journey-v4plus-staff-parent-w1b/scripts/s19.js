const L=require('./lib2');
(async()=>{const b=await L.launch();
for(const em of ['owner','coach']){const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,`qa-q75-${em}@example.test`);await p.waitForTimeout(6000);
let t=await L.body(p);let i=t.indexOf('Messages');console.log(em,'TODAY-MSG',t.slice(i,i+400));console.log(em,'attn',t.match(/Needs you[^|]*\|[^|]*\|[^|]*/)?.[0]);await L.shot(p,'PA4',em+'-today-after-parent-msg');console.log(JSON.stringify(w));await c.close();}
await b.close();})().catch(e=>console.error(e.message));

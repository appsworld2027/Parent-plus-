const L=require('./lib');
(async()=>{const b=await L.launch();
for(const em of ['coach','owner','admin']){const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,`qa-q75-${em}@example.test`);await p.waitForTimeout(5000);
await p.getByRole('button',{name:'Write feedback for parents'}).click().catch(async()=>{console.log(em,'no write feedback btn');});await p.waitForTimeout(12000);
const t=await L.body(p);console.log(em,'studio?',/Prompts|Quick areas|Prepare from my note|Make progress visible/.test(t),'opts',JSON.stringify(await p.locator('select').first().locator('option').allInnerTexts()));console.log(t.slice(0,300));
await L.shot(p,'explore',em+'-feedback');await c.close();}
await b.close();})().catch(e=>console.error(e.message));

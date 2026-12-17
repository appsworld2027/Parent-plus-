const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await L.parentIn(p,'qa-q74-parenta@example.test');await p.waitForTimeout(2000);
await p.getByRole('button',{name:'My family setup'}).click();await p.waitForTimeout(2500);
await p.getByLabel('Your parent name',{exact:true}).fill('QA Q74 Parent A');await p.getByLabel('Family name',{exact:true}).fill('QA Q74 Family A');
const bt=p.getByRole('button',{name:'Create my family workspace'});await bt.scrollIntoViewIfNeeded();console.log(JSON.stringify(await bt.boundingBox()));
await p.screenshot({path:'../evidence/Q74-P-setup-viewport.png'});
await bt.click({force:true});await p.waitForTimeout(4000);console.log((await L.body(p)).slice(0,600));await b.close();})().catch(e=>{console.error(e.message)});

const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,'qa-q114-coach@example.test');await p.waitForTimeout(3000);
await L.goTab(p,'Students');console.log((await L.body(p)).slice(0,1500));await L.btns(p);
await p.getByRole('button',{name:/Add student|Add a student|Add child/i}).first().click().catch(e=>console.log('noaddbtn'));await p.waitForTimeout(1500);
console.log('=== ADD\n',(await L.body(p)).slice(0,2500));await L.btns(p);await L.shot(p,'EXP-addstudent','a');
console.log(JSON.stringify(w));await b.close();})().catch(e=>{console.error(e.message)});

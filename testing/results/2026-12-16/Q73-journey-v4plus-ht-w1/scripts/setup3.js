const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,'qa-q73-coach@example.test');await p.waitForTimeout(3000);
console.log('TODAY0',(await L.body(p)).slice(0,700));
if(await p.getByLabel('Class name').count()){
await p.getByLabel('Class name').fill('Fictional Drawing 5 PM');await p.getByLabel(/Start time today/).fill('17:00');
await p.getByLabel('First names, one per line').fill('Aarav\nMeera\nKabir');await p.getByRole('button',{name:'Create my class'}).click();await p.waitForTimeout(6000);}
await p.reload();await p.waitForTimeout(6000);
console.log('TODAY1',await L.body(p));await L.btns(p);console.log(JSON.stringify(w));
await L.shot(p,'Q73-setup','today-flagon');await b.close();})().catch(e=>{console.error(e.message)});

const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,'qa-q114-coach@example.test');await p.waitForTimeout(3000);
await L.goTab(p,'Students');
await p.getByRole('button',{name:'Add a student'}).first().click();await p.waitForTimeout(1200);
await p.getByLabel('Student name').fill('QA Q114 Arjun');await p.getByLabel('Age (optional)').fill('11');
await p.getByLabel('Guardian name').fill('Q114 Guardian Two');await p.getByLabel('Guardian phone').fill('abc');
await p.getByRole('button',{name:'Save student',exact:true}).click();await p.waitForTimeout(3500);
console.log('BADPHONE save:',await L.alerts(p),'|',(await L.body(p)).slice(60,400));
await p.getByRole('button',{name:'Add a student'}).first().click().catch(()=>{});await p.waitForTimeout(1200);
await p.getByLabel('Student name').fill('QA Q114 Zoya');await p.getByLabel('Age (optional)').fill('7');
await p.getByRole('checkbox').first().click().catch(()=>{});
await p.getByRole('button',{name:'Save student',exact:true}).click();await p.waitForTimeout(3500);
console.log('ZOYA:',await L.alerts(p),'|',(await L.body(p)).slice(60,500));
// open child card
await p.getByText('QA Q114 Meera').first().click();await p.waitForTimeout(2500);
console.log('=== CHILD CARD\n',(await L.body(p)).slice(0,2500));await L.btns(p);await L.shot(p,'EXP-childcard','c');
console.log(JSON.stringify(w));await b.close();})().catch(e=>{console.error(e.message)});

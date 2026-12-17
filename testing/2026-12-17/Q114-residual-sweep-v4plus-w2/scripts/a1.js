const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,'qa-q114-coach@example.test');await p.waitForTimeout(3000);
await L.goTab(p,'Students');
const open=async()=>{await p.getByRole('button',{name:'Add a student'}).first().click();await p.waitForTimeout(1200);};
await open();
// empty submit
await p.getByRole('button',{name:'Save student',exact:true}).click();await p.waitForTimeout(1500);console.log('EMPTY:',await L.alerts(p),'|',(await L.body(p)).match(/Student name[^|]*\|[^|]*\|/)?.[0]);
// invalid age
await p.getByLabel('Student name').fill('QA Q114 Meera');await p.getByLabel('Age (optional)').fill('-3');
await p.getByRole('button',{name:'Save student',exact:true}).click();await p.waitForTimeout(1500);console.log('NEG AGE:',await L.alerts(p));
await p.getByLabel('Age (optional)').fill('200');await p.getByRole('button',{name:'Save student',exact:true}).click();await p.waitForTimeout(1500);console.log('AGE200:',await L.alerts(p));
await p.getByLabel('Age (optional)').fill('9');
await p.getByLabel('Guardian name').fill('Q114 Guardian');await p.getByLabel('Guardian email').fill('not-an-email');
await p.getByRole('button',{name:'Save student',exact:true}).click();await p.waitForTimeout(1500);console.log('BAD EMAIL:',await L.alerts(p));
await p.getByLabel('Guardian email').fill('qa-q114-parent@example.test');await p.getByLabel('Guardian phone').fill('abc');
await p.getByRole('button',{name:'Save student',exact:true}).click();await p.waitForTimeout(1500);console.log('BAD PHONE:',await L.alerts(p),'|',(await L.body(p)).slice(0,100));
await L.shot(p,'ST-add','badphone');
await p.getByLabel('Guardian phone').fill('9876500114');
await p.getByRole('checkbox',{name:/Drawing batch/}).click().catch(async()=>await p.getByText('Drawing batch').last().click());
await p.getByRole('radio',{name:'Beginner'}).click().catch(()=>{});
await p.getByRole('button',{name:'Save student',exact:true}).dblclick();await p.waitForTimeout(4000);
console.log('SAVED:',await L.alerts(p),'|',(await L.body(p)).slice(0,700));
console.log(JSON.stringify(w));await b.close();})().catch(e=>{console.error(e.message)});

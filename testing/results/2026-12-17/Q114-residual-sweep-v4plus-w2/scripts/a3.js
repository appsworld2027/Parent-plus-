const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,'qa-q114-coach@example.test');await p.waitForTimeout(3000);
await L.goTab(p,'Students');
// find the Meera with the batch (second one)
await p.getByText('QA Q114 Meera').last().click();await p.waitForTimeout(2500);
console.log((await L.body(p)).slice(0,300));
console.log('disabled initially:',await p.getByRole('button',{name:'Create Parent invitation'}).isDisabled());
await p.getByLabel('Intended guardian email').fill('qa-q114-parent@example.test').catch(e=>console.log('fill fail'));
await p.getByRole('checkbox',{name:/I checked this guardian email/}).click().catch(async e=>{await p.getByText(/I checked this guardian email/).click()});
await p.getByRole('button',{name:'Create Parent invitation'}).click();await p.waitForTimeout(3500);
console.log('INVITE:',await L.alerts(p),'|',(await L.body(p)).match(/Parent connection.{0,900}/)?.[0]);await L.shot(p,'INV','created');
console.log(JSON.stringify(w));await b.close();})().catch(e=>{console.error(e.message)});

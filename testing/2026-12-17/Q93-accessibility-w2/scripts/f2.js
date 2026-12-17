const L=require('./lib');(async()=>{const {b,p}=await L.ctx();await L.login(p,'qa-q93-coach@example.test',5000);
const msgs=()=>p.evaluate(()=>[...document.querySelectorAll('[role=alert],[role=status],[aria-live]')].map(e=>e.getAttribute('role')+':'+e.innerText.slice(0,120).replace(/\n/g,' ')));
await p.getByRole('tab',{name:'Fees'}).click();await p.waitForTimeout(2500);await p.getByRole('button',{name:'Fee plan'}).click();
await p.getByLabel('New monthly fee in rupees').waitFor({timeout:60000});
await p.getByLabel('UPI id').fill('qaq93@testbank');await p.getByLabel('Name families see').fill('QA Q93 Coach');await p.getByRole('button',{name:'Save payment details'}).click();await p.waitForTimeout(5000);console.log('payee',await msgs());
await p.getByLabel('New monthly fee in rupees').fill('1500');await p.getByLabel('Starts on (YYYY-MM-DD)').fill('2026-12-17');await p.getByRole('button',{name:'Save new fee'}).click();await p.waitForTimeout(6000);console.log('fee',await msgs());
console.log((await L.dump(p)).text.replace(/\n+/g,' | ').slice(200,700));
await p.getByRole('button',{name:'Back to fees'}).click();await p.waitForTimeout(2000);
await p.getByRole('button',{name:'Create monthly invoices'}).click();await p.waitForTimeout(3000);
await p.getByRole('button',{name:/^Dec/}).click().catch(()=>{});await p.waitForTimeout(3000);
console.log('inv',(await L.dump(p)).text.replace(/\n+/g,' | ').slice(60,700));
console.log((await L.dump(p)).ctl.filter(x=>!/tab\||Go back|Menu|🔔/.test(x)).join('\n'));
await b.close()})()

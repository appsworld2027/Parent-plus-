const L=require('./lib');
(async()=>{const b=await L.launch();const {c,p,w}=await L.sess(b,'qa-q124-coach@example.test');
await p.waitForTimeout(3000);await L.goTab(p,'Students');
await p.getByRole('button',{name:/Add a student/}).first().click();await p.waitForTimeout(1000);
await p.getByLabel('Student name').fill('Offline Kid Q124');await p.getByLabel(/^Age/).fill('7');
await p.getByText('Sat 10am').last().click();
await c.setOffline(true);await p.waitForTimeout(1500);
console.log('form offline body:',(await L.body(p)).slice(60,200));
const sv=p.getByRole('button',{name:'Save student',exact:true});console.log('save disabled?',await sv.isDisabled());
await sv.click({timeout:3000}).catch(e=>console.log('click blocked:',e.message.split('\n')[0]));
await p.waitForTimeout(3000);console.log('after offline save click:',(await L.body(p)).slice(0,500));await L.shot(p,'e3','offline-form');
console.log('name kept?',await p.getByLabel('Student name').inputValue());
await c.setOffline(false);await p.waitForTimeout(6000);
console.log('online again, banner?',/offline/i.test(await L.body(p)),'| save disabled?',await sv.isDisabled());
await sv.click({timeout:3000}).catch(e=>console.log('click blocked2'));await p.waitForTimeout(6000);console.log('after retry:',(await L.body(p)).slice(0,300));await L.shot(p,'e3','retry');
// recovery of Fees / Today without reload
await c.setOffline(true);await L.goTab(p,'Fees');await p.waitForTimeout(2000);await c.setOffline(false);await p.waitForTimeout(8000);
console.log('Fees after online (no reload):',(await L.body(p)).slice(0,300));await L.shot(p,'e3','fees-recovered');
await b.close();})();

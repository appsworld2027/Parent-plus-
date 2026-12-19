const L=require('./lib');
(async()=>{const b=await L.launch();const {c,p,w}=await L.sess(b,'qa-q124-coach@example.test');
await p.waitForTimeout(3000);await L.goTab(p,'Students');
console.log('STUDENTS online:',(await L.body(p)).slice(60,260));
await c.setOffline(true);
await L.goTab(p,'Fees');console.log('E2 offline -> Fees:',(await L.body(p)).slice(60,500));await L.shot(p,'e2','offline-fees');
await L.goTab(p,'Today');console.log('E2 offline -> Today:',(await L.body(p)).slice(60,400));await L.shot(p,'e2','offline-today');
await L.goTab(p,'Students');
// offline save of a student
await p.getByRole('button',{name:/Add a student/}).first().click();await p.waitForTimeout(1000);
await p.getByLabel('Student name').fill('Offline Kid Q124');await p.getByLabel(/^Age/).fill('7');
await p.getByText('Sat 10am').last().click();
await p.getByRole('button',{name:'Save student',exact:true}).click();
for(const s of [2,10,25]){await p.waitForTimeout(s*1000-(s>2?(s===10?2000:10000):0));console.log('E3 offline save +'+s+'s:',(await L.body(p)).slice(60,700));await L.shot(p,'e3','offline-save-'+s);}
console.log('name field kept?',await p.getByLabel('Student name').inputValue().catch(()=>'(form gone)'));
await c.setOffline(false);await p.waitForTimeout(1000);
const sv=p.getByRole('button',{name:'Save student',exact:true});console.log('save btn count',await sv.count());
if(await sv.count()){await sv.click();await p.waitForTimeout(6000);console.log('E3 retry online:',(await L.body(p)).slice(0,400));await L.shot(p,'e3','retry-online');}
console.log(JSON.stringify(w));await b.close();})();

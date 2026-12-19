const L=require('./lib');
(async()=>{const b=await L.launch();const {c,p,w}=await L.sess(b,'qa-q124-coach@example.test');await p.waitForTimeout(3500);
const url=()=>p.url().replace(L.BASE,'');
console.log('start url',url());
await L.goTab(p,'Students');console.log('students url',url());
await p.getByRole('button',{name:/Add a student/}).first().click();await p.waitForTimeout(1000);console.log('add form url',url());
await p.getByLabel('Student name').fill('Back Kid');
await p.goBack();await p.waitForTimeout(2500);console.log('after BACK from add form:',url(),(await L.body(p)).slice(0,200));await L.shot(p,'e8','back1');
await L.goTab(p,'Schedule');await L.goTab(p,'Fees');
await p.goBack();await p.waitForTimeout(2000);console.log('BACK from Fees:',url(),(await L.body(p)).slice(60,140));
await p.goBack();await p.waitForTimeout(2000);console.log('BACK again:',url(),(await L.body(p)).slice(0,140));
await p.goBack();await p.waitForTimeout(2500);console.log('BACK again2:',url(),(await L.body(p)).slice(0,140));await L.shot(p,'e8','back-end');
// deep link
for(const d of ['/students','/fees','/c/nonexistent-slug-q124','/parent']){const q=await c.newPage();await q.goto(L.BASE+d);await q.waitForTimeout(4000);console.log('DEEP',d,'->',q.url().replace(L.BASE,''),'|',(await L.body(q)).slice(0,160));await L.shot(q,'e8','deep'+d.replace(/\W/g,'_'));await q.close();}
await b.close();})();

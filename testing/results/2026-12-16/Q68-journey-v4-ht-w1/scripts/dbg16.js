const L=require('./lib');
(async()=>{const b=await L.launch();let cc=await L.ctx(b);let p=await cc.newPage();await L.signin(p,'qa-q68-coach@example.test');await p.waitForTimeout(12000);
await p.getByLabel('Announcement message').fill('Class at 21:00 tonight (fictional).');await p.getByRole('button',{name:'Post announcement'}).click();await p.waitForTimeout(5000);console.log((await L.body(p)).slice(0,300), await L.alerts(p));
const t=await L.body(p);console.log(t.slice(t.indexOf('Announce'),t.indexOf('Announce')+500));
await L.menu(p,'Messages and announcements');console.log(await L.body(p));await L.btns(p);
await b.close();})();

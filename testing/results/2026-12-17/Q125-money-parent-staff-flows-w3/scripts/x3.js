const L=require('./lib');
(async()=>{const b=await L.launch();const p=await (await L.ctx(b)).newPage();const w=L.watch(p);
await L.signin(p,'qa-q125-owner@example.test');await p.waitForTimeout(7000);
await L.tab(p,'Schedule');await p.getByRole('button',{name:'Add a class'}).first().click();await p.waitForTimeout(2000);
await p.getByLabel('Class batch').selectOption({label:'QA Q125 Maths'});
await p.getByLabel(/Start date/).fill('2026-12-17');await p.getByLabel(/Start time/).fill('16:00');await p.getByLabel(/End time/).fill('17:00');await p.getByLabel(/Class room/).fill('Room 1');
await L.shot(p,'x3','form-filled');
await p.getByRole('button',{name:'Save class'}).click();await p.waitForTimeout(5000);console.log(await L.body(p));await L.shot(p,'x3','after-save');
console.log(w.net.filter(x=>/ [45]\d\d$/.test(x)),w.errs);await b.close()})();

const L=require('./lib');const {shot,body,goTab,alerts}=L;
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,'qa-q98-coach@example.test');await p.waitForTimeout(6000);
for(const [d,s,e] of [['2026-12-17','10:00','11:00'],['2026-12-18','17:00','18:00']]){
await goTab(p,'Schedule');await p.getByRole('button',{name:'Add a class'}).click();await p.waitForTimeout(1500);
await p.getByLabel('Class batch').selectOption({label:'Maths batch'});
await p.getByLabel('Start date (YYYY-MM-DD)').fill(d);await p.getByLabel('Start time (HH:MM, 24 hour)').fill(s);await p.getByLabel('End time (HH:MM, 24 hour)').fill(e);await p.getByLabel('Class room or location').fill('Room 1 QA');
await p.getByRole('button',{name:'Save class',exact:true}).click();await p.waitForTimeout(4500);console.log(d,await alerts(p),(await body(p)).slice(0,500));}
await goTab(p,'Today');await p.waitForTimeout(3000);console.log(await body(p));await shot(p,'setup','today-with-class');await L.btns(p);
console.log(w.errs,w.reqs);await b.close();})();

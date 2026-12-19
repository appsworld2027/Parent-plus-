const L=require('./lib');
(async()=>{const b=await L.launch();const {c,p,w}=await L.sess(b,'qa-q124-coach@example.test');
await p.waitForTimeout(3000);
await L.goTab(p,'Schedule');
await p.getByRole('button',{name:'Repeating schedule'}).click();await p.waitForTimeout(1500);
await p.getByLabel('Batch for the repeating schedule').selectOption({label:'Sat 10am'});await p.waitForTimeout(1000);
await p.getByRole('button',{name:'Repeat a class weekly'}).click();await p.waitForTimeout(1500);
console.log('REPEAT3',(await L.body(p)).split('Jump to a date')[1]);await L.shot(p,'s12','repeat3');await L.btns(p);
await b.close();})();

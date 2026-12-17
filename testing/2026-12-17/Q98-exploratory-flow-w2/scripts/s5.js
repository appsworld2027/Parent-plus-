const L=require('./lib');const {shot,body,goTab,alerts}=L;
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,'qa-q98-coach@example.test');await p.waitForTimeout(6000);
for(const [n,gm] of [['Aarav Q98','qa-q98-parenta@example.test'],['Meera Q98','qa-q98-parentb@example.test'],['Kabir Q98','']]){
await goTab(p,'Students');await p.getByRole('button',{name:'Add a student'}).click();await p.waitForTimeout(1500);
await p.getByLabel('Student name').fill(n);await p.getByLabel('Guardian name').fill('Guardian of '+n);if(gm)await p.getByLabel('Guardian email').fill(gm);
await p.getByRole('checkbox',{name:/Maths batch/}).check().catch(async e=>{await p.getByText('Maths batch').last().click()});
await p.getByRole('button',{name:'Save student',exact:true}).click();await p.waitForTimeout(3500);console.log(n,await alerts(p),(await body(p)).slice(0,300));}
await goTab(p,'Students');console.log(await body(p));
console.log(w.errs,w.reqs);await b.close();})();

const L=require('./lib');
(async()=>{const b=await L.launch();const {c,p,w}=await L.sess(b,'qa-q124-coach@example.test');
await p.waitForTimeout(3000);await L.goTab(p,'Students');
for(const [n,age,g,em] of [['Aarav Q124',8,'Rina Q124','qa-q124-parent@example.test'],['Meera Q124',10,'Rina Q124',''],['Zoya Q124',6,'Sam Q124','']]){
 await p.getByRole('button',{name:/Add a student/}).first().click();await p.waitForTimeout(1200);
 await p.getByLabel('Student name').fill(n);await p.getByLabel(/^Age/).fill(String(age));await p.getByLabel('Guardian name').fill(g);if(em)await p.getByLabel('Guardian email').fill(em);
 await p.getByText('Sat 10am').last().click();
 const t=Date.now();await p.getByRole('button',{name:'Save student',exact:true}).click();
 await p.waitForTimeout(3500);console.log(n,'saved?',Date.now()-t,(await L.body(p)).slice(0,260));
}
await L.shot(p,'s16','after');await b.close();})();

const L=require('./lib');
(async()=>{const b=await L.launch();let c=await L.ctx(b);let p=await c.newPage();
await L.signin(p,'qa-q68-coach@example.test');await p.waitForTimeout(3000);await L.goTab(p,'Students');await p.waitForTimeout(3000);
await p.getByRole('button',{name:'Add a student'}).click();await p.waitForTimeout(1500);await p.getByLabel('Student name').fill('Aarav QA');await p.getByText('Maths Grade 6').first().click();await p.getByRole('button',{name:'Save student',exact:true}).click();await p.waitForTimeout(3000);
console.log('back count',await p.getByRole('button',{name:'Back to students'}).count());
await p.getByRole('button',{name:'Back to students'}).click();await p.waitForTimeout(3000);await L.shot(p,'dbg','afterback');console.log(await p.url());
await p.getByRole('button',{name:'Back to students'}).click().catch(e=>console.log('2nd click err'));await p.waitForTimeout(3000);console.log((await L.body(p)).slice(100,500));
await b.close();})();

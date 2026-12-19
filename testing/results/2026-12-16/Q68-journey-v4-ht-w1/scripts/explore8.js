const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,'qa-q68-coach@example.test');await p.waitForTimeout(2500);
await p.getByRole('tab',{name:/Students/}).click();await p.waitForTimeout(2500);console.log('STU',await L.body(p));await L.btns(p);
await p.getByText('Aarav QA').first().click();await p.waitForTimeout(2500);console.log('DETAIL',await L.body(p));await L.btns(p);await L.shot(p,'explore','student');
await b.close();})();

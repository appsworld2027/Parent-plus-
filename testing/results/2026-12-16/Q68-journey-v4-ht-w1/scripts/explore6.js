const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,'qa-q68-coach@example.test');await p.waitForTimeout(2500);
console.log('NOW',await p.evaluate(()=>new Date().toString()));
await p.getByRole('button',{name:'Create my class'}).click();await p.waitForTimeout(1500);console.log('EMPTY->',(await L.body(p)).slice(900,1500));
await p.getByLabel('Class name').fill('Maths Grade 6');await p.getByLabel('Start time today (24-hour)').fill('21:00');
await p.getByLabel('First names, one per line').fill('Aarav QA\nMeera QA\nKabir QA');
await p.getByRole('button',{name:'Create my class'}).click();await p.waitForTimeout(5000);console.log('AFTER',await L.body(p));await L.shot(p,'explore','quickstart');
await b.close();})();

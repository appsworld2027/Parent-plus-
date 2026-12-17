const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,'qa-q68-coach@example.test');console.log(await L.body(p));
await p.getByLabel('Your name',{exact:true}).fill('QA Q68 Tutor');await p.getByLabel('Academy name',{exact:false}).first().fill('QA-Q68 Maths Home Tuition');
await p.getByRole('button',{name:'Create my workspace'}).click();await p.waitForTimeout(6000);console.log('AFTER',await L.body(p));await L.shot(p,'explore','after-academy');
console.log(await p.getByRole('tab').allInnerTexts());await b.close();})();

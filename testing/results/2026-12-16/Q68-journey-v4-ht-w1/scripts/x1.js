const L=require('./lib');
(async()=>{const b=await L.launch();let c=await L.ctx(b);let p=await c.newPage();
await L.signin(p,'qa-q68-coach@example.test');await p.waitForTimeout(9000);await L.goTab(p,'Students');await p.waitForTimeout(3000);
await L.btns(p);
const o=p.getByRole('button',{name:/Aarav QA/}).first();console.log(await o.count());await o.click();await p.waitForTimeout(3000);await L.btns(p);
await b.close();})();

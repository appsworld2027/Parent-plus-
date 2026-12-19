const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await p.goto(L.BASE+'/parent/signup');
await p.getByRole('textbox',{name:'Email address'}).fill('qa-q68-parenta@example.test');
await p.getByLabel('Password',{exact:true}).fill(L.PW);await p.getByLabel('Confirm password',{exact:true}).fill(L.PW);
await p.getByRole('button',{name:'Create account',exact:true}).click();await p.waitForTimeout(6000);
console.log(p.url(),await L.body(p));await L.btns(p);await L.shot(p,'explore','parent-after-signup');
await b.close();})();

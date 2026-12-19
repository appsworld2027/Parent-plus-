const L=require('./lib');
(async()=>{const b=await L.launch();const p=await (await L.ctx(b)).newPage();const w=L.watch(p);
const bd=async t=>console.log(t,(await L.body(p)).slice(0,1100));
await p.goto(L.BASE+'/');await p.getByRole('textbox',{name:'Email address'}).fill('qa-q123-owner@example.test');await p.getByLabel('Password',{exact:true}).fill(L.PW);await p.getByRole('button',{name:'Sign in',exact:true}).click();
await p.getByRole('tab',{name:/Fees/}).waitFor({timeout:30000});await p.getByRole('tab',{name:/Fees/}).click();await p.waitForTimeout(2500);
await p.getByRole('button',{name:'Create monthly invoices'}).click();await p.waitForTimeout(2500);await bd('CREATE');await L.shot(p,'Q123-RT-6348','create-screen');
await p.getByRole('button',{name:'Dec'}).first().click();await p.waitForTimeout(2000);await bd('DEC');await L.shot(p,'Q123-RT-6348','dec-screen');await p.getByRole('button',{name:/Create these invoices/}).click();await p.waitForTimeout(1500);await p.getByRole('button',{name:'Confirm fee save'}).click();await p.waitForTimeout(5000);await bd('AFTER');await L.shot(p,'Q123-RT-6348','after-create');
console.log(JSON.stringify(w.net.filter(x=>/invoice|fee/.test(x))));await b.close()})();

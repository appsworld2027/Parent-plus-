const L=require('./lib');
(async()=>{const b=await L.launch();const p=await (await L.ctx(b)).newPage();const w=L.watch(p);
const bd=async t=>console.log(t,(await L.body(p)).slice(0,900));
await p.goto(L.BASE+'/parent');await p.getByRole('textbox',{name:'Email address'}).fill('qa-q123-parent@example.test');await p.getByLabel('Password',{exact:true}).fill(L.PW);await p.getByRole('button',{name:'Sign in',exact:true}).click();
await p.getByRole('button',{name:/Pay .* by UPI/}).waitFor({timeout:40000});await p.getByRole('button',{name:/Pay .* by UPI/}).click();await p.waitForTimeout(1500);
await p.getByRole('button',{name:'I have paid'}).click();await p.waitForTimeout(3000);
const t=await L.body(p);console.log('AFTER paid:',t.slice(t.indexOf('Fees'),t.indexOf('Fees')+700));await L.shot(p,'Q123-RT-claim','after-i-have-paid');
console.log(JSON.stringify(w.net.filter(x=>/claim|fee|[45]\d\d$/.test(x))));await b.close()})();

const L=require('./lib');
(async()=>{const b=await L.launch();const p=await (await L.ctx(b)).newPage();const w=L.watch(p);
const bd=async t=>console.log(t,(await L.body(p)).slice(0,1500));
await p.goto(L.BASE+'/');await p.getByRole('textbox',{name:'Email address'}).fill('qa-q123-coach@example.test');await p.getByLabel('Password',{exact:true}).fill(L.PW);await p.getByRole('button',{name:'Sign in',exact:true}).click();
await p.waitForTimeout(8000);await p.getByText('QA-Q123 Academy · Coach').first().click();await p.waitForTimeout(4000);
await p.getByRole('tab',{name:/Students/}).click();await p.waitForTimeout(3000);
await p.getByText('QA Q123 Aarav').first().click();await p.waitForTimeout(3500);await bd('PROFILE');await L.shot(p,'Q123-RT-6346','profile');
const s=p.getByText(/Safety/i);console.log('safety nodes',await s.count());
// announce
await p.getByRole('tab',{name:/Today/}).click();await p.waitForTimeout(3000);
const an=p.getByRole('button',{name:/^Post$/}).first();console.log('announce btn',await an.count());
console.log(JSON.stringify(w.net.filter(x=>/ [45]\d\d$/.test(x))));await b.close()})();

const L=require('./lib');
(async()=>{const b=await L.launch();const p=await (await L.ctx(b)).newPage();const w=L.watch(p);
const bd=async t=>console.log(t,(await L.body(p)).slice(0,1500));
await p.goto(L.BASE+'/');await p.getByRole('textbox',{name:'Email address'}).fill('qa-q123-coach@example.test');await p.getByLabel('Password',{exact:true}).fill(L.PW);await p.getByRole('button',{name:'Sign in',exact:true}).click();
await p.waitForTimeout(8000);await p.getByText('QA-Q123 Academy · Coach').first().click();await p.waitForTimeout(4000);
await p.getByRole('tab',{name:/Post/}).click();await p.waitForTimeout(4000);
await p.getByRole('button',{name:/Choose a batch|QA Q123 Maths/}).first().click().catch(()=>{});await p.waitForTimeout(800);
const ta=p.getByLabel(/What happened today/);await ta.fill('Q123 coach note: Aarav practised counting well.');
await p.getByRole('button',{name:'Save',exact:true}).click();await p.waitForTimeout(4000);await bd('AFTER SAVE');await L.shot(p,'Q123-RT-6345','coach-after-save');
const rs=p.getByRole('button',{name:/Review and share/});console.log('review btn',await rs.count());if(await rs.count()){await rs.first().click();await p.waitForTimeout(3000);await bd('REVIEW');await L.shot(p,'Q123-RT-6345','coach-review-share');}
console.log(JSON.stringify(w.net.filter(x=>/ [45]\d\d$/.test(x))));await b.close()})();

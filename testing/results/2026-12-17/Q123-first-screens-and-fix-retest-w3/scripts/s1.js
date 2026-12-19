const L=require('./lib');
(async()=>{const b=await L.launch();const p=await (await L.ctx(b)).newPage();const w=L.watch(p);
const bd=async t=>console.log(t,(await L.body(p)).slice(0,1500));
await p.goto(L.BASE+'/');await p.getByRole('textbox',{name:'Email address'}).fill('qa-q123-coach@example.test');await p.getByLabel('Password',{exact:true}).fill(L.PW);await p.getByRole('button',{name:'Sign in',exact:true}).click();
await p.waitForTimeout(9000);await bd('COACH HOME');await L.shot(p,'Q123-RT-6345','coach-staff-home');
await p.getByRole('tab',{name:/Students/}).click();await p.waitForTimeout(4000);await bd('STUDENTS');await L.shot(p,'Q123-RT-6345','coach-students');
await p.getByRole('tab',{name:/Post/}).click();await p.waitForTimeout(5000);await bd('POST');await L.shot(p,'Q123-RT-6345','coach-post');
console.log(JSON.stringify(w.net.filter(x=>/ [45]\d\d$/.test(x))));await b.close()})();

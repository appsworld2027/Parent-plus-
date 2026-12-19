const L=require('./lib');
(async()=>{const b=await L.launch();
for(const [wd,h] of [[360,740],[1280,800]]){const c=await L.ctx(b,{viewport:{width:wd,height:h}});const p=await c.newPage();await p.goto(L.BASE+'/');await p.getByRole('textbox',{name:'Email address'}).waitFor();await p.waitForTimeout(800);
 const ov=await p.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth}));console.log(wd,'overflow',JSON.stringify(ov));await L.shot(p,'Q123-FS-25',wd+'px-landing');
 await p.getByRole('button',{name:'Create an account'}).click();await p.waitForTimeout(600);await L.shot(p,'Q123-FS-25',wd+'px-signup');await c.close();}
const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
// Enter key submit + double tap
await p.goto(L.BASE+'/');await p.getByRole('textbox',{name:'Email address'}).fill('qa-q123-nobody@example.test');await p.getByLabel('Password',{exact:true}).fill('WrongPass#1');await p.getByLabel('Password',{exact:true}).press('Enter');await p.waitForTimeout(3500);
console.log('enter key ->',w.net.filter(x=>/token/.test(x)).length,'token calls;',(await L.body(p)).includes('Check your email and password'));
w.net.length=0;await p.getByRole('button',{name:'Sign in',exact:true}).dblclick();await p.waitForTimeout(4000);console.log('dblclick -> token calls',w.net.filter(x=>/token/.test(x)).length);
// long email / special chars
await p.getByRole('textbox',{name:'Email address'}).fill('a'.repeat(300)+'@example.test');await p.getByRole('button',{name:'Sign in',exact:true}).click();await p.waitForTimeout(2500);console.log('long email ->',(await L.body(p)).slice(60,400));
await p.getByRole('textbox',{name:'Email address'}).fill('  Qa-Q123-Exists@Example.Test  ');await p.getByLabel('Password',{exact:true}).fill(L.PW);await p.getByRole('button',{name:'Sign in',exact:true}).click();await p.waitForTimeout(6000);console.log('case+spaces email ->',(await L.body(p)).slice(0,200));
// back button on signup
const p2=await (await L.ctx(b)).newPage();await p2.goto(L.BASE+'/');await p2.getByRole('button',{name:'Create an account'}).click();await p2.waitForTimeout(500);await p2.goBack();await p2.waitForTimeout(1200);console.log('browser back from signup ->',p2.url(),(await L.body(p2)).slice(60,200));
await p2.goto(L.BASE+'/parent/signup');await p2.reload();await p2.waitForTimeout(1500);console.log('reload parent/signup ->',(await L.body(p2)).slice(0,160));
await p2.goto(L.BASE+'/nonexistent-page');await p2.waitForTimeout(1500);console.log('404 path ->',(await L.body(p2)).slice(0,200));await L.shot(p2,'Q123-FS-26','unknown-path');
await b.close()})();

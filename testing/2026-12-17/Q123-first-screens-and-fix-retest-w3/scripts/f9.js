const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
const bd=async t=>console.log(t,(await L.body(p)).slice(0,700));
await p.goto(L.BASE+'/');await p.getByText('Sign up as a Parent').click();await p.waitForTimeout(1500);await bd('PARENT landing');await L.shot(p,'Q123-FS-20','parent-landing');console.log(p.url());
console.log(JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('input,button,a[href]')].filter(e=>e.offsetParent).map(e=>{const r=e.getBoundingClientRect();return (e.getAttribute('aria-label')||e.placeholder||e.innerText||'').slice(0,30)+':'+Math.round(r.width)+'x'+Math.round(r.height)}))));
await p.getByRole('button',{name:'Back to sign in'}).click();await p.waitForTimeout(1000);await bd('P signin');await L.shot(p,'Q123-FS-20b','parent-signin');await p.getByRole('button',{name:'Sign in',exact:true}).click();await p.waitForTimeout(1000);await bd('P empty');
await p.getByRole('textbox',{name:'Email address'}).fill('qa-q123-nobody@example.test');await p.getByLabel('Password',{exact:true}).fill('WrongPass#1234');await p.getByRole('button',{name:'Sign in',exact:true}).click();await p.waitForTimeout(500);await bd('P busy');await p.waitForTimeout(5000);await bd('P unknown');await L.shot(p,'Q123-FS-21','parent-unknown');
const cb=p.getByRole('button',{name:'Create an account'});if(await cb.count()){await cb.click();await p.waitForTimeout(1000);await bd('P signup');await L.shot(p,'Q123-FS-22','parent-signup');}
// forgot password path
await p.goto(L.BASE+'/');await p.getByText('Forgot password?').click();await p.waitForTimeout(1000);await bd('FORGOT');await L.shot(p,'Q123-FS-23','forgot');
console.log(JSON.stringify(w.net));await b.close()})();

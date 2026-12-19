const L=require('./lib');
(async()=>{const b=await L.launch();const p=await (await L.ctx(b)).newPage();const w=L.watch(p);
const bd=async t=>console.log(t,(await L.body(p)).slice(0,1500));
await p.goto(L.BASE+'/parent');await p.getByRole('textbox',{name:'Email address'}).fill('qa-q123-parent@example.test');await p.getByLabel('Password',{exact:true}).fill(L.PW);await p.getByRole('button',{name:'Sign in',exact:true}).click();
await p.getByRole('button',{name:/Pay .* by UPI/}).waitFor({timeout:40000});await L.shot(p,'Q123-RT-6317','parent-fees-block');
await p.getByRole('button',{name:/Pay .* by UPI/}).click();await p.waitForTimeout(3000);await bd('PAY');await L.shot(p,'Q123-RT-6435','pay-screen');
console.log(JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('button,a[href],[role=tab]')].filter(e=>e.offsetParent).map(e=>{const r=e.getBoundingClientRect();return (e.getAttribute('aria-label')||e.innerText||'').slice(0,40).replace(/\n/g,' ')+':'+Math.round(r.height)}))));
console.log('upi:// visible:',/upi:\/\//.test(await p.locator('body').innerText()));await b.close()})();

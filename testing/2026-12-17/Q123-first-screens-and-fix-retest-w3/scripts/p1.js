const L=require('./lib');
(async()=>{const b=await L.launch();const p=await (await L.ctx(b)).newPage();const w=L.watch(p);
const bd=async t=>console.log(t,(await L.body(p)).slice(0,1500));
await p.goto(L.BASE+'/parent');await p.getByRole('textbox',{name:'Email address'}).fill('qa-q123-parent@example.test');await p.getByLabel('Password',{exact:true}).fill(L.PW);await p.getByRole('button',{name:'Sign in',exact:true}).click();
await p.waitForTimeout(9000);await bd('HOME');await L.shot(p,'Q123-RT-parent','home');
console.log(JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('button,a[href],[role=tab]')].filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||e.innerText||'').slice(0,40).replace(/\n/g,' ')))));
console.log(JSON.stringify(w.net.filter(x=>/ [45]\d\d$/.test(x))));await b.close()})();

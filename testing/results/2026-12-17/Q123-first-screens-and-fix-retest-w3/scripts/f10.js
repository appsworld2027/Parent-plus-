const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
const bd=async t=>console.log(t,(await L.body(p)).slice(0,900));
await p.goto(L.BASE+'/parent/signup');await p.getByRole('textbox',{name:'Email address'}).fill('qa-q123-parent1@example.test');await p.getByLabel('Password',{exact:true}).fill(L.PW);await p.getByLabel('Confirm password',{exact:true}).fill(L.PW);
const t0=Date.now();await p.getByRole('button',{name:'Create account',exact:true}).click();
for(const ms of [800,3000,6000,12000]){await p.waitForTimeout(ms);await bd('+'+ms);}
console.log('t',Date.now()-t0);await L.shot(p,'Q123-FS-24','parent-first-screen');
console.log(JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('input,button,a[href],[role=tab]')].filter(e=>e.offsetParent).map(e=>{const r=e.getBoundingClientRect();return (e.getAttribute('aria-label')||e.placeholder||e.innerText||'').slice(0,28).replace(/\n/g,' ')+':'+Math.round(r.width)+'x'+Math.round(r.height)}))));
console.log(JSON.stringify(w.net.filter(x=>/ [45]\d\d$/.test(x))));await b.close()})();

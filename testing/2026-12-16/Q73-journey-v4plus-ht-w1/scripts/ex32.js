const L=require('./lib');const full=async p=>(await p.locator('body').innerText()).replace(/\n+/g,' | ');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,'qa-q73-coach@example.test');await p.waitForTimeout(3500);
await L.menu(p,'Settings and account');await p.getByRole('button',{name:'Your personal style',exact:true}).click();await p.waitForTimeout(3500);
const t=await full(p);console.log(t.slice(t.indexOf('☰')+2,t.indexOf('☰')+3500));await L.btns(p);
console.log(JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('[role=radio],[role=switch],[role=checkbox]')].map(e=>[e.getAttribute('aria-label'),e.getAttribute('aria-checked')]))));await L.shot(p,'Q73-ex','persona');await b.close();})().catch(e=>console.log(e.message.slice(0,200)));

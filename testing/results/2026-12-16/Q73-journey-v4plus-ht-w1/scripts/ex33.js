const L=require('./lib');const full=async p=>(await p.locator('body').innerText()).replace(/\n+/g,' | ');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,'qa-q73-coach@example.test');await p.waitForTimeout(3500);
await L.menu(p,'Settings and account');await p.getByRole('button',{name:'Your personal style',exact:true}).click();await p.waitForTimeout(3500);
await p.getByRole('button',{name:'Theme Mint'}).click();await p.waitForTimeout(1200);
const t=await full(p);console.log(t.slice(t.indexOf('Theme | '),t.indexOf('Theme | ')+80),'...');
const i=t.search(/Preview|preview/);console.log(t.slice(i-100,i+500));await L.btns(p);await b.close();})().catch(e=>console.log(e.message.slice(0,200)));

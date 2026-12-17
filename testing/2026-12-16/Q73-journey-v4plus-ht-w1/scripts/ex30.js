const L=require('./lib');const full=async p=>(await p.locator('body').innerText()).replace(/\n+/g,' | ');
const open=async(p,n)=>{await L.menu(p,'Settings and account');await p.getByRole('button',{name:n,exact:true}).click();await p.waitForTimeout(3000);};
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,'qa-q73-coach@example.test');await p.waitForTimeout(3500);
for(const n of ['Your answers for parents','Made for you to share','How your page is doing']){await open(p,n);const t=await full(p);console.log('\n##',n,'\n',t.slice(t.indexOf('☰')+2,t.indexOf('☰')+1600));await L.btns(p);await L.shot(p,'Q73-ex',n.replace(/\W+/g,'').slice(0,12));}
await b.close();})().catch(e=>console.log(e.message));

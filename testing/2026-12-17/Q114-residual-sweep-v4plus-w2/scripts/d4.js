const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,'qa-q114-coach@example.test');await p.waitForTimeout(3000);
for(const t of ['Schedule','Post','Students','Fees']){await L.goTab(p,t);console.log('=== TAB',t,'\n',(await L.body(p)).slice(0,1800));await L.btns(p);await L.shot(p,'EXP-tab',t);}
await p.getByRole('button',{name:'Menu'}).first().click();await p.waitForTimeout(1200);console.log('=== MENU\n',(await L.body(p)).slice(0,2500));await L.btns(p);await L.shot(p,'EXP-menu','m');
console.log(JSON.stringify(w));await b.close();})().catch(e=>{console.error(e.message)});

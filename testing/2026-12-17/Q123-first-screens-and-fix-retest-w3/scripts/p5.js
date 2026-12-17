const L=require('./lib');
(async()=>{const b=await L.launch();const p=await (await L.ctx(b)).newPage();const w=L.watch(p);
const bd=async t=>console.log(t,(await L.body(p)).slice(0,1100));
await p.goto(L.BASE+'/parent');await p.getByRole('textbox',{name:'Email address'}).fill('qa-q123-parent@example.test');await p.getByLabel('Password',{exact:true}).fill(L.PW);await p.getByRole('button',{name:'Sign in',exact:true}).click();
await p.getByRole('tab',{name:/Receipts/}).waitFor({timeout:40000}).catch(()=>console.log('no receipts tab'));await p.waitForTimeout(1500);
const tabs=await p.getByRole('tab').allInnerTexts();console.log('tabs',tabs);await bd('HOME');await L.shot(p,'Q123-RT-6315','parent-inbox');
await p.getByRole('tab',{name:/Receipts/}).click();await p.waitForTimeout(2500);const t=await L.body(p);console.log('RECEIPTS:',t.slice(t.indexOf('Receipts'),t.indexOf('Receipts')+500));await L.shot(p,'Q123-RT-6315','parent-receipts');
await p.getByRole('tab',{name:/Schedule/}).click().catch(()=>{});await p.waitForTimeout(1500);const t2=await L.body(p);console.log('SCHEDULE:',t2.slice(t2.indexOf('Schedule'),t2.indexOf('Schedule')+300));
console.log(JSON.stringify(w.net.filter(x=>/ [45]\d\d$/.test(x))));await b.close()})();

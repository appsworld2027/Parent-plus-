const L=require('./lib');
(async()=>{const b=await L.launch();const p=await (await L.ctx(b)).newPage();const w=L.watch(p);
const bd=async t=>console.log(t,(await L.body(p)).slice(0,1400));
await p.goto(L.BASE+'/parent');await p.getByRole('textbox',{name:'Email address'}).fill('qa-q123-parent@example.test');await p.getByLabel('Password',{exact:true}).fill(L.PW);await p.getByRole('button',{name:'Sign in',exact:true}).click();
await p.getByText('Fees',{exact:true}).first().waitFor({timeout:40000});await p.waitForTimeout(2500);const t=await L.body(p);console.log('HOME fees:',t.slice(t.indexOf('Fees'),t.indexOf('Fees')+500));await L.shot(p,'Q123-RT-6315','parent-home-after-confirm');
console.log(JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('button,[role=tab]')].filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||e.innerText||'').slice(0,30).replace(/\n/g,' ')))));
const rc=p.getByRole('tab',{name:/Receipts/});if(await rc.count()){await rc.click();await p.waitForTimeout(1500);await bd('RECEIPTS');}
await p.getByRole('button',{name:'Parent Explore'}).click();await p.waitForTimeout(2000);await bd('EXPLORE');await L.shot(p,'Q123-RT-6315','explore');
await b.close()})();

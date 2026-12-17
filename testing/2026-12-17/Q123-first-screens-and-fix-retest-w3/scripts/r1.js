const L=require('./lib');
(async()=>{const b=await L.launch();const p=await (await L.ctx(b)).newPage();const w=L.watch(p);
const bd=async t=>console.log(t,(await L.body(p)).slice(0,1300));
await p.goto(L.BASE+'/');await p.getByRole('textbox',{name:'Email address'}).fill('qa-q123-owner@example.test');await p.getByLabel('Password',{exact:true}).fill(L.PW);await p.getByRole('button',{name:'Sign in',exact:true}).click();
await p.waitForTimeout(7000);await bd('AFTER SIGNIN');await L.shot(p,'Q123-RT-0','owner-after-signin');
const tab=p.getByRole('tab',{name:/Fees/});if(await tab.count()){await tab.click();await p.waitForTimeout(3000);await bd('FEES');await L.shot(p,'Q123-RT-fees','fees');
console.log(JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('input,button,a[href],[role=tab],select')].filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||e.innerText||'').slice(0,40).replace(/\n/g,' ')))));}
await b.close()})();

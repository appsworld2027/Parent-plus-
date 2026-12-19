const L=require('./lib');
(async()=>{const b=await L.launch();const p=await (await L.ctx(b)).newPage();const w=L.watch(p);
const bd=async t=>console.log(t,(await L.body(p)).slice(0,1100));
await p.goto(L.BASE+'/');await p.getByRole('textbox',{name:'Email address'}).fill('qa-q123-coach1@example.test');await p.getByLabel('Password',{exact:true}).fill(L.PW);await p.getByRole('button',{name:'Sign in',exact:true}).click();
await p.getByRole('tab',{name:/Today/}).waitFor({timeout:40000});await p.waitForTimeout(4000);await bd('TODAY');await L.shot(p,'Q123-FS-18','today-returning');
await p.getByRole('tab',{name:/Today/}).click();await p.waitForTimeout(2500);await bd('TODAY2');await L.shot(p,'Q123-FS-19','today-tab');
// Staff screen
await p.getByRole('button',{name:'Menu'}).first().click();await p.waitForTimeout(1500);await bd('MENU');await L.shot(p,'Q123-RT-menu','menu');
const st=p.getByRole('button',{name:/Staff/}).first();if(await st.count()){await st.click();await p.waitForTimeout(4000);await bd('STAFF');await L.shot(p,'Q123-RT-STAFF','staff');}
console.log(JSON.stringify(w.net.filter(x=>/pending|[45]\d\d$/.test(x))));await b.close()})();

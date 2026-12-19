const L=require('./lib');
(async()=>{const b=await L.launch();const p=await (await L.ctx(b)).newPage();const w=L.watch(p);
const bd=async t=>console.log(t,(await L.body(p)).slice(0,1700));
await p.goto(L.BASE+'/');await p.getByRole('textbox',{name:'Email address'}).fill('qa-q123-owner@example.test');await p.getByLabel('Password',{exact:true}).fill(L.PW);await p.getByRole('button',{name:'Sign in',exact:true}).click();
await p.getByRole('tab',{name:/Fees/}).waitFor({timeout:30000});await p.getByRole('tab',{name:/Fees/}).click();await p.waitForTimeout(2500);
await p.getByRole('button',{name:'Paid',exact:true}).click().catch(()=>{});await p.waitForTimeout(1500);await bd('PAIDLIST');
await p.getByText('QA Q123 Aarav').first().click();await p.waitForTimeout(3000);await bd('INVOICE');await L.shot(p,'Q123-RT-V2-20','coach-invoice');
const rc=p.getByRole('button',{name:/receipt/i}).first();if(await rc.count()){await rc.click();await p.waitForTimeout(2000);await bd('RECEIPT');await L.shot(p,'Q123-RT-6440','coach-receipt');}
await b.close()})();

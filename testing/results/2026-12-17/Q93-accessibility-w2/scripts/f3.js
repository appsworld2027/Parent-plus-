const L=require('./lib');(async()=>{const {b,p}=await L.ctx();await L.login(p,'qa-q93-coach@example.test',5000);
await p.getByRole('tab',{name:'Fees'}).click();await p.waitForTimeout(2500);await p.getByRole('button',{name:'Create monthly invoices'}).click({timeout:120000});await p.getByRole('button',{name:'Create these invoices'}).waitFor({timeout:60000});
await p.getByRole('button',{name:'Create these invoices'}).click();await p.waitForTimeout(3000);
let d=await L.dump(p);console.log(d.text.replace(/\n+/g,' | ').slice(60,700));console.log(d.ctl.filter(x=>!/tab\||Go back|Menu|🔔/.test(x)).join('\n'));
const cf=p.getByRole('button',{name:/Confirm fee save/});if(await cf.count()){await cf.click();await p.waitForTimeout(8000);d=await L.dump(p);console.log('AFTER CONFIRM',d.text.replace(/\n+/g,' | ').slice(60,700));console.log('focus',await L.focused(p));}
await b.close()})()

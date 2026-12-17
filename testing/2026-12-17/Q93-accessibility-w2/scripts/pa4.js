const L=require('./lib');(async()=>{const {b,p}=await L.ctx();await L.plogin(p,'qa-q93-parent@example.test',7000);
await p.getByRole('button',{name:'Add a child'}).click();await p.waitForTimeout(1500);
await p.getByLabel('Child name').fill('QA Q93 Meera');await p.getByRole('radio',{name:'Child colour sky'}).click();
console.log('radio checked after click',await p.getByRole('radio',{name:'Child colour sky'}).getAttribute('aria-checked'));
await p.getByRole('button',{name:'Save child'}).click();await p.waitForTimeout(6000);
let d=await L.dump(p);console.log(d.text.replace(/\n+/g,' | ').slice(0,900));console.log(d.ctl.join('\n'));
await p.screenshot({path:L.EV+'NF03-parent-home-child.png'});
const o=await L.audit(p,'NF03-parent-home-child');console.log(L.sum(o),o.smallList.join(';'));
await b.close()})()

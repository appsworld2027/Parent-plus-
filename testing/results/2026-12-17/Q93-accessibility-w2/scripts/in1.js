const L=require('./lib');(async()=>{const {b,p}=await L.ctx();await L.login(p,'qa-q93-coach@example.test',4000);
await p.getByRole('tab',{name:'Students'}).click();await p.waitForTimeout(3000);await p.getByRole('button',{name:'View profile for QA Q93 Meera'}).click();await p.waitForTimeout(4000);
let d=await L.dump(p);console.log(d.ctl.filter(x=>/onnect|nvit|Create/i.test(x)).join('\n'));
await p.getByLabel('Invitation guardian email').fill('qa-q93-parent@example.test');await p.getByRole('button',{name:'Create Parent invitation'}).click();await p.waitForTimeout(4000);
d=await L.dump(p);const t=d.text.replace(/\n+/g,' | ');console.log(t.slice(t.indexOf('Parent connection')-20,t.indexOf('Parent connection')+900));console.log(d.ctl.filter(x=>/onnect|nvit|Create|Copy|Share|code|WhatsApp|message/i.test(x)).join('\n'));
await p.screenshot({path:L.EV+'invite-full.png',fullPage:true});
await b.close()})()

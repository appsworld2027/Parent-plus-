const L=require('./lib');(async()=>{const {b,p}=await L.ctx(390,1400);await L.login(p,'qa-q93-coach@example.test',4000);
await p.getByRole('tab',{name:'Students'}).click();await p.waitForTimeout(3000);await p.getByRole('button',{name:'View profile for QA Q93 Meera'}).click();await p.waitForTimeout(4000);
await p.getByLabel('Invitation guardian email').fill('qa-q93-parent@example.test');await p.getByRole('checkbox',{name:'I checked the intended guardian email'}).click();await p.getByRole('button',{name:'Create Parent invitation'}).click();await p.waitForTimeout(5000);
const d=await L.dump(p);const mm=d.text.match(/[a-f0-9]{64}/);if(mm)require('fs').writeFileSync('/tmp/claude-0/s/934626150196/scratchpad/q93-code.txt',mm[0]);const t=d.text.replace(/\n+/g,' | ');console.log(t.slice(t.indexOf('Parent connection')-20,t.indexOf('Parent connection')+900));
console.log(d.ctl.filter(x=>/invit|connect|Parent|check|DIV\|check/i.test(x)).join('\n'));
await p.getByLabel('Invitation guardian email').scrollIntoViewIfNeeded();await p.screenshot({path:L.EV+'invite-form.png'});
await b.close()})()

const L=require('./lib');const fs=require('fs');(async()=>{const {b,p}=await L.ctx();await L.plogin(p,'qa-q93-parent@example.test',9000);
const code=fs.readFileSync('/tmp/claude-0/s/934626150196/scratchpad/q93-code.txt','utf8').trim();
await p.getByRole('button',{name:'Connect a coach'}).click({timeout:90000});await p.waitForTimeout(1500);
await p.getByLabel('Coach invitation code').fill(code);await p.getByRole('button',{name:'Review coach invitation'}).click();await p.waitForTimeout(6000);
let d=await L.dump(p);let t=d.text.replace(/\n+/g,' | ');console.log(t.slice(t.indexOf('Connect your coach')-5,t.indexOf('Connect your coach')+900));console.log(d.ctl.filter(x=>/DIV\|pres/.test(x)==false).slice(-8).join('\n'));
await p.screenshot({path:L.EV+'NF03-parent-claim-step2.png'});
await b.close()})()

const L=require('./lib');(async()=>{const {b,p}=await L.ctx(390,900);await L.login(p,'qa-q93-coach@example.test',9000);
await p.getByRole('button',{name:'Refresh Parent requests'}).click({timeout:60000});await p.waitForTimeout(3500);
const el=p.getByRole('button',{name:'Approve Parent connection for QA Q93 Meera'});await el.scrollIntoViewIfNeeded();await p.screenshot({path:L.EV+'coach-approve-card.png'});
const d=await L.dump(p);console.log(d.ctl.filter(x=>/DIV\|check|Approve|Reject|email|verif/i.test(x)).join('\n'));
const t=d.text.replace(/\n+/g,' | ');console.log(t.slice(t.indexOf('Parent connections'),t.indexOf('Parent connections')+900));
await b.close()})()

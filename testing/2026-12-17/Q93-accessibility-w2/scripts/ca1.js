const L=require('./lib');(async()=>{const {b,p}=await L.ctx();await L.login(p,'qa-q93-coach@example.test',9000);
await p.getByRole('button',{name:'Refresh Parent requests'}).click({timeout:60000});await p.waitForTimeout(4000);
let d=await L.dump(p);let t=d.text.replace(/\n+/g,' | ');console.log(t.slice(t.indexOf('Parent connections'),t.indexOf('Parent connections')+700));console.log(d.ctl.filter(x=>/pprove|eject|ecline|Verify|claim|connect/i.test(x)).join('\n'));
await b.close()})()

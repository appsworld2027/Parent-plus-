const L=require('./lib');(async()=>{const {b,p}=await L.ctx();await L.login(p,'qa-q93-coach@example.test',4000);
await p.getByRole('tab',{name:'Schedule'}).click();await p.waitForTimeout(2000);
let d=await L.dump(p);console.log(d.text.slice(60,1200));console.log(d.ctl.join('\n'));
await b.close()})()

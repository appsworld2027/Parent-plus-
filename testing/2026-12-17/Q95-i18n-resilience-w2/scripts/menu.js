const L=require('./lib');(async()=>{const {b,p}=await L.ctx();await L.login(p,'qa-q95-coach@example.test',3000);
await p.getByRole('button',{name:'Menu',exact:true}).click();await p.waitForTimeout(1500);
console.log(await L.txt(p,2500));await p.screenshot({path:L.EV+'menu.png'});await b.close()})()

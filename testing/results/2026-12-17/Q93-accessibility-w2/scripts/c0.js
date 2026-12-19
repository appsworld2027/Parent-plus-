const L=require('./lib');(async()=>{const {b,p}=await L.ctx();await L.login(p,'qa-q93-coach@example.test',9000);
await p.screenshot({path:L.EV+'dbg1.png'});console.log((await L.dump(p)).text.slice(0,300));
await p.evaluate(L.AXE||'0');
await p.screenshot({path:L.EV+'dbg2.png'});console.log((await L.dump(p)).ctl.slice(0,6));
await b.close()})()

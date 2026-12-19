const L=require('./lib');(async()=>{const {b,p}=await L.ctx();await L.login(p,'qa-q93-coach@example.test',8000);
await p.screenshot({path:L.EV+'r0.png'});const d=await L.dump(p);console.log(d.url,d.text.slice(0,300));console.log(d.ctl.slice(0,8));await b.close()})()

const L=require('./lib');(async()=>{const {b,p}=await L.ctx();await p.goto(L.BASE+'/parent',{waitUntil:'networkidle'});await p.waitForTimeout(2000);console.log((await L.dump(p)).text.replace(/\n+/g,' | ').slice(0,300));
await L.plogin(p,'qa-q93-parent@example.test',4000);const d=await L.dump(p);console.log(d.url,d.text.replace(/\n+/g,' | ').slice(0,900));console.log(d.ctl.join('\n'));
await p.screenshot({path:L.EV+'parent-after-login.png'});await b.close()})()

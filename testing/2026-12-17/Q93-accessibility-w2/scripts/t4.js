const L=require('./lib');(async()=>{const {b,p}=await L.ctx();await L.login(p,'qa-q93-coach@example.test',3000);
for(const w of [2000,5000,10000]){await p.waitForTimeout(w);console.log(w,await p.evaluate(()=>document.body.innerText.replace(/\n+/g,' | ').slice(150,700)));}
await p.screenshot({path:L.EV+'today-late.png',fullPage:true});
await b.close()})()

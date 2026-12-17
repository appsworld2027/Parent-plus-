const L=require('./lib');(async()=>{const {b,p}=await L.ctx();await L.login(p,'qa-q93-coach@example.test',4000);
await p.getByRole('tab',{name:'Schedule'}).click();
for(const w of [1000,3000,6000]){await p.waitForTimeout(w);console.log(w,(await L.dump(p)).text.replace(/\n+/g,' | ').slice(300,700));}
await p.getByRole('button',{name:'Thu, 17 Dec'}).click();await p.waitForTimeout(3000);console.log('after pick',(await L.dump(p)).text.replace(/\n+/g,' | ').slice(300,800));
await b.close()})()

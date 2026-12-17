const L=require('./lib');(async()=>{const {b,p}=await L.ctx();await L.login(p,'qa-q93-coach@example.test',5000);
p.on('response',async r=>{if(/rpc\/(create_fee|confirm|record)/.test(r.url())){let t='';try{t=(await r.text()).slice(0,140)}catch{}console.log('RPC',r.status(),r.url().split('/rpc/')[1],t)}});
await p.getByRole('tab',{name:'Fees'}).click();await p.waitForTimeout(3000);
await p.getByRole('button',{name:'Create monthly invoices'}).click({timeout:120000});await p.waitForTimeout(2500);
await p.getByRole('button',{name:/^(✓ )?Dec$/}).click();await p.waitForTimeout(3000);
console.log((await L.dump(p)).text.replace(/\n+/g,' | ').slice(60,420));
await p.getByRole('button',{name:'Create these invoices'}).click();await p.waitForTimeout(2000);await p.getByRole('button',{name:'Confirm fee save'}).click();await p.waitForTimeout(30000);
console.log('after',(await L.dump(p)).text.replace(/\n+/g,' | ').slice(60,700));
await b.close()})()

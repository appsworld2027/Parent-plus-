const L=require('./lib');(async()=>{const {b,p}=await L.ctx(390,900);await L.login(p,'qa-q93-coach@example.test',9000);
p.on('response',async r=>{if(/rpc\/(approve|decide|resolve|review|claim)/.test(r.url())){let t='';try{t=(await r.text()).slice(0,200)}catch{}console.log('RPC',r.status(),r.url().split('/rpc/')[1],t)}});
await p.getByRole('button',{name:'Refresh Parent requests'}).click({timeout:60000});await p.waitForTimeout(3500);
let d=await L.dump(p);let t=d.text.replace(/\n+/g,' | ');console.log(t.slice(t.indexOf('Parent connections'),t.indexOf('Parent connections')+600));
const btn=p.getByRole('button',{name:'Approve Parent connection for QA Q93 Meera'});console.log('approve btn count',await btn.count());
if(await btn.count()){await btn.scrollIntoViewIfNeeded();await btn.click();await p.waitForTimeout(6000);d=await L.dump(p);t=d.text.replace(/\n+/g,' | ');console.log('after click',t.slice(t.indexOf('Parent connections'),t.indexOf('Parent connections')+600));}
await b.close()})()

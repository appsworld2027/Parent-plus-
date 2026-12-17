const L=require('./lib');(async()=>{const {b,p}=await L.ctx();const t0=Date.now();p.on('response',r=>{if(/auth\/v1/.test(r.url()))console.log(Date.now()-t0,r.status(),r.url().split('supabase.co')[1].slice(0,50))});
await L.login(p,'qa-q93-coach@example.test',1000);console.log((await L.dump(p)).text.slice(0,120).replace(/\n/g,'|'));await b.close()})()

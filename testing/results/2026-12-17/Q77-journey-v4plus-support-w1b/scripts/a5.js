const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();await p.goto(L.BASE+'/');
for(let i=0;i<3;i++){const r=await p.evaluate(async([k,pw])=>{const t=Date.now();try{const r=await fetch('https://zcgcnycnanqkbdlwojln.supabase.co/auth/v1/token?grant_type=password',{method:'POST',headers:{apikey:k,'content-type':'application/json'},body:JSON.stringify({email:'qa-q77-owner@example.test',password:pw})});return [r.status,Date.now()-t]}catch(e){return ['err '+e.message,Date.now()-t]}},[L.KEY,L.PW]);console.log(r);}
await b.close();})();

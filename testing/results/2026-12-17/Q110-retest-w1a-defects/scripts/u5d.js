const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const T0=Date.now();const pend={};
p.on('request',r=>{if(r.url().includes('supabase.co/rest'))pend[r.url()+r.method()]=Date.now()-T0;});
p.on('requestfinished',r=>{delete pend[r.url()+r.method()];});p.on('requestfailed',r=>{console.log('FAILED',Date.now()-T0,r.url().split('supabase.co')[1].slice(0,100),r.failure()?.errorText);delete pend[r.url()+r.method()];});
p.on('response',async r=>{const u=r.url();if(r.status()>=400&&u.includes('supabase'))console.log('ERR',Date.now()-T0,r.status(),u.split('supabase.co')[1].slice(0,100));});
await L.signin(p,'qa-q110-ownera@example.test');await p.getByRole('button',{name:/Write feedback for parents/}).waitFor({timeout:40000});
await p.getByRole('button',{name:/Write feedback for parents/}).click();await p.waitForTimeout(30000);
console.log('still pending after 30s:',JSON.stringify(Object.entries(pend).map(([k,v])=>[k.split('supabase.co')[1]?.slice(0,90),v])));await b.close();})();

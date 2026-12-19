const L=require('./lib');const {shot,body}=L;
(async()=>{const b=await L.launch();const c=await L.ctx(b);const q=await c.newPage();const net=[];
q.on('response',r=>{const u=r.url();if(u.includes('supabase.co')&&r.status()>=400)net.push(r.status()+' '+u.split('supabase.co')[1].slice(0,70))});
await L.parentIn(q,'qa-q98-parenta@example.test');await q.waitForTimeout(15000);
console.log((await body(q)).slice(0,900));console.log(net);await shot(q,'m5','parentA-state');await b.close();})();

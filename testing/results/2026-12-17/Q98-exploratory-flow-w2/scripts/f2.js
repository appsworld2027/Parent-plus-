const L=require('./lib');const {shot,body,alerts}=L;
(async()=>{const b=await L.launch();const cc=await L.ctx(b);const p=await cc.newPage();const net=[];
p.on('response',r=>{const u=r.url();if(u.includes('supabase.co')&&r.status()>=400)net.push(r.status()+' '+u.split('supabase.co')[1].slice(0,60))});
await L.signin(p,'qa-q98-coach@example.test');console.log(await L.ready(p,'Post announcement'));await p.waitForTimeout(4000);
const t=await body(p);const k=t.indexOf('Needs you');console.log(t.slice(k,k+700));console.log(net);await shot(p,'f2','coach');await b.close();})();

const L=require('./lib');const {shot,body}=L;
(async()=>{const b=await L.launch();const c=await L.ctx(b);const q=await c.newPage();const net=[];
q.on('response',r=>{const u=r.url();if(u.includes('supabase.co'))net.push(Math.round(Date.now()/1000)%1000+' '+r.status()+' '+u.split('supabase.co')[1].slice(0,60))});
const t0=Date.now();await L.parentIn(q,'qa-q98-parentb@example.test');
for(let i=0;i<8;i++){await q.waitForTimeout(5000);const t=await body(q);console.log(Date.now()-t0,t.length,/Loading…/.test(t),/Send message/.test(t));}
console.log(net.slice(-25).join('\n'));await shot(q,'m2','p');await b.close();})();

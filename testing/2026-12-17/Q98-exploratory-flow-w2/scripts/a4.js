const L=require('./lib');const {shot,body}=L;
(async()=>{const b=await L.launch();
for(const who of ['parenta','parentb']){const c=await L.ctx(b);const q=await c.newPage();const net=[];
q.on('response',async r=>{const u=r.url();if(u.includes('/rpc/')){let bd='';try{bd=(await r.text()).slice(0,160)}catch{}net.push(u.split('/rpc/')[1]+' '+r.status()+' '+bd)}});
const t0=Date.now();await L.parentIn(q,`qa-q98-${who}@example.test`);
for(let i=0;i<6;i++){await q.waitForTimeout(3000);const t=await body(q);const k=t.indexOf('Class attendance');console.log(who,Date.now()-t0,t.slice(k,k+330));if(/present|absent|late/i.test(t.slice(k+60,k+330)))break;}
console.log(net.filter(x=>/attend/i.test(x)).join('\n'));await shot(q,'a4',who);await c.close();}
await b.close();})();

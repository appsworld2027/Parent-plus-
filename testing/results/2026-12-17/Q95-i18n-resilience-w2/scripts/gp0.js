const L=require('./lib');(async()=>{const {b,p}=await L.ctx(390,844);const t0=Date.now();
const reqs=[];p.on('requestfinished',r=>{});p.on('response',r=>{if(r.url().includes('supabase'))reqs.push(r.status()+' '+r.url().slice(30,110)+' '+(Date.now()-t0))});
await p.goto(L.BASE+'/c/chitrakala-q95',{waitUntil:'domcontentloaded'});
for(let i=0;i<8;i++){await p.waitForTimeout(5000);console.log(Date.now()-t0,(await L.txt(p,120)).replace(/\n/g,' | '));}
console.log(reqs.join('\n'));await b.close()})()

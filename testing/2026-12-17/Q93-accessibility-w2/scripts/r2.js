const L=require('./lib');(async()=>{const {b,p}=await L.ctx();await L.login(p,'qa-q93-coach@example.test',6000);
const reqs=[];p.on('response',r=>{if(/supabase/.test(r.url()))reqs.push(r.status()+' '+r.url().split('supabase.co')[1].slice(0,70)+' t='+Date.now())});
for(let i=1;i<=3;i++){reqs.length=0;
await p.getByRole('button',{name:'Menu',exact:true}).click();await p.waitForTimeout(600);await p.getByRole('button',{name:'Settings and account',exact:true}).click();await p.waitForTimeout(1000);
const t0=Date.now();await p.getByRole('button',{name:'Your personal style',exact:true}).click();
let ok=false;for(let k=0;k<60;k++){await p.waitForTimeout(500);if(/Make it yours/.test((await L.dump(p)).text)){ok=true;break}}
console.log('visit',i,'content after ms',ok?Date.now()-t0:'NEVER(30s)','reqs',reqs.map(x=>x.split(' t=')[0]).join(' ; '));
await p.getByRole('tab',{name:'Today'}).click();await p.waitForTimeout(2500);}
await b.close()})()

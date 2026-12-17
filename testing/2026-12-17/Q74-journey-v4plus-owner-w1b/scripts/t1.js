const L=require('./lib2');
(async()=>{const b=await L.launch();
for(let i=0;i<4;i++){const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);const reqs=[];
p.on('response',r=>{const u=r.url();if(u.includes('supabase.co')&&!u.includes('/auth/'))reqs.push([Date.now()-t0,u.split('supabase.co/')[1].slice(0,45),r.status()])});
const t0=Date.now();await p.goto(L.BASE+'/');await p.getByRole('textbox',{name:'Email address'}).fill('qa-q74-owner@example.test');await p.getByLabel('Password',{exact:true}).fill(L.PW);await p.getByRole('button',{name:'Sign in',exact:true}).click();
let ok=false;for(let k=0;k<60;k++){await p.waitForTimeout(2000);if(await p.getByRole('button',{name:'Write feedback for parents'}).count()){ok=true;break;}}
console.log('run',i,'secs to Today ready',(Date.now()-t0)/1000,ok,'nreq',reqs.length,'slowest',JSON.stringify(reqs.slice().sort((a,b)=>b[0]-a[0]).slice(0,1)));
await c.close();}
await b.close();})().catch(e=>{console.error(e.message)});

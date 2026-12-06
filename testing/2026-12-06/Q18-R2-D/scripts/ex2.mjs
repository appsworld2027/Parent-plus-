import {launch,BASE,dump,shot,coach,signin,EMAIL,PW} from './lib.mjs';
const body=process.argv[2]; const [w,h]=(process.env.SIZE||'390x844').split('x').map(Number);
const b=await launch(); const ctx=await b.newContext({viewport:{width:w,height:h}}); const p=await ctx.newPage();
p.on('response',r=>{if(r.status()>=400)console.log('HTTP',r.status(),r.request().method(),r.url().slice(0,140))});
if(process.env.ROLE==='parent'){ await signin(p,EMAIL('parent'),PW,'parent'); await p.waitForTimeout(4000);} else await coach(p,process.env.ACCT||'coach');
const fn=new Function('p','shot','dump','return (async()=>{'+body+'})()');
try{ await fn(p,shot,dump);}catch(e){console.log('ERR',e.message.slice(0,300)); await dump(p);}
await b.close();

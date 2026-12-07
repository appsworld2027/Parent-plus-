import {launch,BASE,dump,shot,coach} from './lib.mjs';
const steps=JSON.parse(process.argv[2]);
const b=await launch(); const ctx=await b.newContext({viewport:{width:390,height:844}}); const p=await ctx.newPage();
await coach(p);
for(const s of steps){ try{
 if(s.startsWith('url:')) await p.goto(BASE+s.slice(4),{waitUntil:'networkidle'});
 else if(s.startsWith('label:')) await p.getByLabel(s.slice(6),{exact:true}).first().click();
 else await p.getByRole('button',{name:s,exact:true}).first().click();
 await p.waitForTimeout(2500);
}catch(e){console.log('STEPFAIL',s,e.message.slice(0,100))} }
await dump(p,+process.env.N||3000); if(process.env.SHOT) await shot(p,process.env.SHOT);
await b.close();

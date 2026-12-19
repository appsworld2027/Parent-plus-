import {launch,BASE,dump,shot,PW,EMAIL,signin,STATE} from './lib.mjs';
const b=await launch(); const ctx=await b.newContext({viewport:{width:390,height:844}}); const p=await ctx.newPage();
await signin(p,EMAIL(process.argv[2]||'coach'),PW);
await p.waitForTimeout(6000); await p.goto(BASE+'/coach',{waitUntil:'networkidle'}); await p.waitForTimeout(4000); await dump(p,800);
if(await p.getByLabel('Your name',{exact:true}).count()){
 await p.getByLabel('Your name',{exact:true}).fill(process.argv[3]||'Meera Q44 Test');
 await p.getByLabel('Academy name',{exact:true}).fill(process.argv[4]||'Q44 Test Academy');
 await p.getByRole('button',{name:'Create my workspace'}).click(); await p.waitForTimeout(8000);
}
await dump(p,2500); await shot(p,'setup-onboarded-coach');
await ctx.storageState({path:STATE+'x.json'});
await b.close();

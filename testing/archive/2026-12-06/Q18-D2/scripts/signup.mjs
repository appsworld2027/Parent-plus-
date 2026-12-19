import {launch,BASE,dump,shot,DIR} from './lib.mjs';
const role=process.argv[2]; const email=process.argv[3]; const pw=process.env.QA_PW;
const b=await launch(); const ctx=await b.newContext({viewport:{width:390,height:844}}); const p=await ctx.newPage();
p.on('console',m=>{if(m.type()==='error')console.log('CONSOLE',m.text().slice(0,200))});
p.on('response',r=>{if(r.status()>=400)console.log('HTTP',r.status(),r.url().slice(0,120))});
await p.goto(BASE+'/'+role+'/signup',{waitUntil:'networkidle'});
await p.getByLabel('Email address',{exact:true}).fill(email);
await p.getByLabel('Password',{exact:true}).fill(pw);
await p.getByLabel('Confirm password',{exact:true}).fill(pw);
await p.getByRole('button',{name:'Create account',exact:true}).click(); await p.waitForTimeout(6000);
await dump(p); await shot(p,`signup-${role}`);

await b.close();

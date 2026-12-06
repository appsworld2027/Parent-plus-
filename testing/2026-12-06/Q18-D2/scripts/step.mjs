// usage: node step.mjs <coach|parent> <w>x<h> '<js body using p>'
import {launch,BASE,dump,shot,DIR} from './lib.mjs';
export const EMAIL={coach:'qa-q29-r1-coach@example.test',parent:'qa-q29-r1-parent@example.test'}; const PW='QaQ29-Str0ng!Pass-2026';
const [role,size,body]=process.argv.slice(2); const [w,h]=size.split('x').map(Number);
const b=await launch(); const ctx=await b.newContext({viewport:{width:w,height:h}}); const p=await ctx.newPage();
p.on('console',m=>{if(m.type()==='error')console.log('CONSOLE',m.text().slice(0,200))});
p.on('response',r=>{if(r.status()>=400)console.log('HTTP',r.status(),r.request().method(),r.url().slice(0,140))});
await p.goto(BASE+(role==='parent'?'/parent':'/'),{waitUntil:'networkidle'});
await p.getByLabel('Email address',{exact:true}).fill(EMAIL[role]); await p.getByLabel('Password',{exact:true}).fill(PW);
await p.getByRole('button',{name:'Sign in',exact:true}).click(); await p.waitForTimeout(5000);
const fn=new Function('p','shot','dump','return (async()=>{'+body+'})()');
try{ await fn(p,shot,dump);}catch(e){console.log('ERR',e.message.slice(0,400)); await dump(p);}
await b.close();

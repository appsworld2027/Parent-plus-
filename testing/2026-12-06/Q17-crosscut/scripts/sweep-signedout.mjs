import {launch,BASE} from './lib.mjs'; import {audit,SIZES} from './audit.mjs';
const b=await launch();
for(const s of SIZES){ const ctx=await b.newContext({viewport:{width:s[0],height:s[1]}}); const p=await ctx.newPage();
 for(const [app,path] of [['coach','/'],['parent','/parent']]){
  const t=Date.now(); await p.goto(BASE+path); await p.getByRole('button',{name:'Sign in',exact:true}).waitFor({timeout:30000}); const ms=Date.now()-t;
  await audit(p,`${app}-signin`,s,{reachMs:ms});
  await p.getByRole('button',{name:'Create an account'}).click(); await audit(p,`${app}-signup`,s);
  await p.getByRole('button',{name:'Back to sign in'}).click(); await p.getByRole('button',{name:'Forgot password?'}).click(); await audit(p,`${app}-forgot`,s);
 } await ctx.close(); }
await b.close();

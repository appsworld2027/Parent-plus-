import * as H from './h3.mjs';
export default async function({browser,L,log,pw}){
  for(const [role,tag] of [['coach','coach1'],['coach2','coach2']]){
    const ctx=await L.newCtx(browser); const p=await ctx.newPage(); await p.goto(L.BASE,{waitUntil:'networkidle'});
    await p.getByLabel('Email address',{exact:true}).fill(L.emailFor(role)); await p.getByLabel('Password',{exact:true}).fill(pw); await p.getByRole('button',{name:'Sign in',exact:true}).click();
    await p.getByRole('tab',{name:'Today',exact:true}).waitFor({timeout:60000}); const n=await H.waitNeeds(p); log(tag+' fresh sign-in (second device): '+n.slice(0,70));
    await H.shotAt(p,'coach-needs-you-X-006','01-'+tag+'-second-device','Needs you'); await ctx.close(); }
}

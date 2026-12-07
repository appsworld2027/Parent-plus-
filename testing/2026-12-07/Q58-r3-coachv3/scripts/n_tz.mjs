import * as H from './h3.mjs'; import {cloneCtx} from './lib2.mjs';
export default async function({coach:page,browser,L,log,q}){
  const legs=[['2026-12-06T18:29:00Z','Asia/Kolkata','ist-2359-dec6'],['2026-12-06T18:31:00Z','America/Los_Angeles','dev-LA-0001']];
  for(const [time,tz,tag] of legs){
    const {ctx,page:p}=await cloneCtx(browser,page,{tz,time});
    try{ await p.goto(L.BASE,{waitUntil:'networkidle'}); await p.getByRole('tab',{name:'Today',exact:true}).waitFor({timeout:40000}); await p.waitForTimeout(1500);
      const n=await H.waitNeeds(p); const t=await H.text(p,9000); const hd=t.split('\n').find(l=>/^(Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day,/.test(l)); const ac=(t.match(/\d{4}-\d{2}-\d{2} · [A-Za-z\/_]+/)||[''])[0];
      log(`${tag} [clock ${time} device ${tz}]: header="${hd}" academy-date-line="${ac}" needs="${n.slice(0,60)}"`); await H.shot(p,'coach-needs-you-X-010','leg-'+tag);
    }catch(e){ log(tag+' ERR '+String(e).slice(0,120)); await H.shot(p,'coach-needs-you-X-010','leg-'+tag+'-err'); } await ctx.close(); }
}

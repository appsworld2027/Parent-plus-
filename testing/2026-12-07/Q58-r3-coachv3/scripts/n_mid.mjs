import * as H from './h3.mjs'; import {cloneCtx} from './lib2.mjs';
export default async function({coach:page,browser,L,log,q}){
  const {ctx,page:p}=await cloneCtx(browser,page,{tz:'Asia/Kolkata',time:'2026-12-06T18:29:40Z'});
  await p.goto(L.BASE,{waitUntil:'networkidle'}); await p.getByRole('tab',{name:'Today',exact:true}).waitFor({timeout:40000}); await H.waitNeeds(p);
  const hd=async()=>{ const t=await H.text(p,9000); return [t.split('\n').find(l=>/^(Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day,/.test(l)), (t.match(/\d{4}-\d{2}-\d{2} · [A-Za-z\/_]+/)||[''])[0], (await H.needs(p)).slice(0,70)]; };
  log('before midnight (23:59:40 IST Dec 6): '+JSON.stringify(await hd())); await H.shot(p,'coach-needs-you-X-011','01-before-midnight');
  await p.clock.runFor(30000); await p.waitForTimeout(1500);
  log('after midnight, screen left open (00:00:10 IST Dec 7): '+JSON.stringify(await hd())); await H.shot(p,'coach-needs-you-X-011','02-after-midnight-left-open');
  await p.clock.runFor(120000); await p.waitForTimeout(1500);
  log('2 minutes later: '+JSON.stringify(await hd()));
  await H.tab(p,'Schedule'); await H.tab(p,'Today'); await H.waitNeeds(p); log('after tab switch: '+JSON.stringify(await hd())); await H.shot(p,'coach-needs-you-X-011','03-after-tab-switch');
  // act: add a follow-up on the stale screen, see which date it takes
  await ctx.close();
}

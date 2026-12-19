import {cloneCtx} from './lib5b.mjs';
export default async function({parent,coach,browser,L,log}){
  const hdr=async p=>((await L.text(p,3000)).match(/(Sunday|Monday), \d+ \w+/)||['none'])[0];
  {const {ctx,page}=await cloneCtx(browser,parent,{tz:'America/New_York',time:'2026-12-06T18:29:30Z'});
  await page.goto(L.BASE+'/parent',{waitUntil:'networkidle'}); await page.getByRole('tab',{name:/Home/}).first().waitFor({timeout:20000}); await page.waitForTimeout(3000);
  log('parent before midnight: '+await hdr(page)); for(const id of ['child-progress-timeline-X-009','parent-quick-signals-X-016']) await L.shot(page,id,'01-before');
  await page.clock.fastForward(120000); await page.waitForTimeout(2000); log('parent 2 min later, untouched: '+await hdr(page));
  await page.getByRole('button',{name:'Refresh',exact:true}).first().click().catch(()=>{}); await page.waitForTimeout(3500); log('parent after Refresh tap: '+await hdr(page)); for(const id of ['child-progress-timeline-X-009','parent-quick-signals-X-016']) await L.shot(page,id,'02-after-midnight'); await ctx.close();}
  {const {ctx,page}=await cloneCtx(browser,coach,{tz:'America/New_York',time:'2026-11-30T18:29:30Z'});
  await page.goto(L.BASE,{waitUntil:'networkidle'}); await page.getByRole('tab',{name:'Students'}).waitFor({timeout:20000}); await page.getByRole('tab',{name:'Students'}).click(); await page.waitForTimeout(1500);
  await page.getByRole('button',{name:'View profile for Ria Q56 Test',exact:true}).click(); await page.waitForTimeout(3500);
  const m=async()=>JSON.stringify(await page.getByRole('button',{name:/^Prepare .* report/}).evaluateAll(es=>es.map(e=>e.getAttribute('aria-label'))));
  log('coach card before: '+await m()); await L.shot(page,'coach-plus-child-card-X-014','01-before');
  await page.clock.fastForward(120000); await page.waitForTimeout(1500); log('coach card 2 min later: '+await m());
  await page.getByRole('button',{name:'Back to students'}).click(); await page.waitForTimeout(1000); await page.getByRole('button',{name:'View profile for Ria Q56 Test',exact:true}).click(); await page.waitForTimeout(3000); log('coach card after reopen: '+await m()); await L.shot(page,'coach-plus-child-card-X-014','02-after-midnight'); await ctx.close();}
}

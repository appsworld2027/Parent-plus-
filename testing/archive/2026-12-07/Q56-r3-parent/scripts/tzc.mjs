import {cloneCtx} from './lib5b.mjs';
export default async function({coach,browser,L,log}){
  for(const [k,iso] of [['A-2359-IST-30nov','2026-11-30T18:29:30Z'],['B-0001-IST-1dec','2026-11-30T18:31:00Z'],['C-year-start-0001','2025-12-31T18:31:00Z']]){
    const {ctx,page}=await cloneCtx(browser,coach,{tz:'America/New_York',time:iso});
    await page.goto(L.BASE,{waitUntil:'networkidle'}); await page.getByRole('tab',{name:'Students'}).waitFor({timeout:20000}).catch(()=>{}); await page.waitForTimeout(2500);
    const today=(await L.text(page,3000)).match(/(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday), \d+ \w+/)?.[0];
    await page.getByRole('tab',{name:'Students'}).click().catch(()=>{}); await page.waitForTimeout(1500);
    await page.getByRole('button',{name:'View profile for Ria Q56 Test',exact:true}).click().catch(()=>{}); await page.waitForTimeout(3500);
    const months=await page.getByRole('button',{name:/^Prepare .* report/}).evaluateAll(es=>es.map(e=>e.getAttribute('aria-label')||e.innerText));
    log(`${k} ${iso} today="${today}" childcard months=${JSON.stringify(months)}`);
    const b=page.getByRole('button',{name:/^Prepare .* report/}).first(); await b.scrollIntoViewIfNeeded().catch(()=>{}); await L.shot(page,'coach-plus-child-card-X-013',k); await ctx.close();
  }
}

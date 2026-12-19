import {cloneCtx} from './lib5b.mjs';
export default async function({parent,browser,L,log}){
  for(const [k,iso] of [['A-2359-IST-6dec','2026-12-06T18:29:30Z'],['B-0001-IST-7dec','2026-12-06T18:31:00Z']]){
    const {ctx,page}=await cloneCtx(browser,parent,{tz:'America/New_York',time:iso});
    await page.goto(L.BASE+'/parent',{waitUntil:'networkidle'}); await page.getByRole('tab',{name:/Home/}).first().waitFor({timeout:20000}); await page.waitForTimeout(4000);
    const t=await L.text(page,5000);
    log(`${k} ${iso}: banner=${/new update/.test(t)} todaysClass=${/Today’s class/.test(t)} signals=${/Running late/.test(t)} header=${(t.match(/(Sunday|Monday), \d+ \w+/)||[''])[0]}`);
    for(const id of ['parent-notification-badge-X-008','parent-quick-signals-X-015','parent-quick-signals-SC-013']) await L.shot(page,id,k); await ctx.close();
  }
}

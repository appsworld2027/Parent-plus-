import {cloneCtx} from './lib5b.mjs';
// Parent app with a faked clock and a device time zone different from the academy (Asia/Kolkata). Reuses the parent session via storageState (no new sign-in).
export default async function({parent,browser,L,log,q}){
  
  const cases=[['A-2359-IST-6dec','2026-12-06T18:29:30Z'],['B-0001-IST-7dec','2026-12-06T18:31:00Z'],['C-month-end-2359','2026-11-30T18:29:30Z'],['D-month-start-0001','2026-11-30T18:31:00Z'],['E-year-end-2359','2025-12-31T18:29:30Z'],['F-year-start-0001','2025-12-31T18:31:00Z']];
  for(const tzid of ['America/New_York','Asia/Kolkata']){
    for(const [k,iso] of cases){
      const {ctx,page}=await cloneCtx(browser,parent,{tz:tzid,time:iso});
      await page.goto(L.BASE+'/parent',{waitUntil:'networkidle'}); await page.getByRole('tab',{name:/Parent Home|Home/}).first().waitFor({timeout:15000}).catch(()=>{}); await page.waitForTimeout(3500);
      const t=await L.text(page,3500); const d=(t.match(/(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday), \d+ \w+( \d{4})?/)||['none'])[0];
      const week=(t.match(/Mon\n\d+\nTue\n\d+\nWed\n\d+\nThu\n\d+\nFri\n\d+\nSat\n\d+\nSun\n\d+/)||['noweek'])[0].replace(/\n/g,' ');
      log(`${tzid} ${k} (${iso}): header="${d}" week="${week}" updates=${/COACH FEEDBACK/.test(t)} signedIn=${!/Sign in/.test(t.slice(0,300))}`);
      await L.shot(page,'child-progress-timeline-X-008',`${tzid.split('/')[1]}-${k}`); await ctx.close();
    }
  }
}

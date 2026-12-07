export default async function({browser,L,log,pw}){
  const c=await browser.newContext({viewport:{width:390,height:844},timezoneId:'America/Los_Angeles',locale:'en-IN'}); const p=await c.newPage();
  await L.shiftClock(p,'2026-12-10T18:29:00Z'); await L.signIn(p,pw,'coach');
  const look=async(lab)=>{ await p.getByRole('tab',{name:'Today',exact:true}).click({force:true}); await p.waitForTimeout(9000);
    const t=await L.text(p,6000); log(lab+' date: '+(t.match(/(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday), \d+ \w+/)||[''])[0]+' | overdue lines: '+t.split('\n').filter(l=>/overdue|Fees collected|fee/i.test(l)).slice(0,6).join(' / '));
    await L.shot(p,'needs-you-fees-overdue-X-010','R13-'+lab);
    await p.getByRole('tab',{name:'Fees',exact:true}).click({force:true}); await p.waitForTimeout(4000);
    const f=await L.text(p,2500); log(lab+' fees: '+f.split('\n').filter(l=>/Overdue|Due ₹|overdue/i.test(l)).slice(0,4).join(' / ')); await L.shot(p,'fee-reminders-X-016','R14-'+lab); };
  await look('a-1223-2359ist');
  await p.clock.setFixedTime(new Date('2026-12-10T18:31:00Z')); await p.reload({waitUntil:'networkidle'}); await p.waitForTimeout(6000);
  await look('b-1211-0001ist');
  await c.close();
}

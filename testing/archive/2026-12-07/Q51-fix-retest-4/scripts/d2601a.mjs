// adds classes: 2026-12-31 18:00 (future, QA-DEF-2601) and two classes earlier today (08:00, 09:00) for the check-in streak (QA-DEF-2502)
export default async function({page,L,log}){
  for(const [d,s,e] of [['2026-12-31','18:00','19:00'],[L.todayIST(),'08:00','08:45'],[L.todayIST(),'09:00','09:45']]){
    await page.getByRole('tab',{name:'Schedule',exact:true}).click(); await page.waitForTimeout(2500);
    await page.getByRole('button',{name:'Add a class'}).click(); await page.waitForTimeout(1500);
    await page.getByLabel('Start date (YYYY-MM-DD)').fill(d);
    await page.getByLabel('Start time (HH:MM, 24 hour)').fill(s); await page.getByLabel('End time (HH:MM, 24 hour)').fill(e);
    await page.getByRole('button',{name:'Save class'}).click(); await page.waitForTimeout(4000);
    log(`${d} ${s}: `+(await L.lines(page,/Class saved|could|not/i,2500)).slice(0,2).join(' | '));
  }
}

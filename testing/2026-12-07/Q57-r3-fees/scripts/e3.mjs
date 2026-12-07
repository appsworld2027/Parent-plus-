export default async function({page,L,log}){
  await page.reload({waitUntil:'domcontentloaded'}); await page.waitForTimeout(6000);
  for(const [d,s,e] of [['2026-12-08','16:00','17:00'],['2026-12-09','16:00','17:00']]){
    await page.getByRole('tab',{name:'Schedule',exact:true}).click(); await page.waitForTimeout(1500);
    const back=page.getByRole('button',{name:'Back to classes',exact:true}); if(await back.count()) await back.click().catch(()=>{});
    await page.getByRole('button',{name:'Add a class'}).click(); await page.waitForTimeout(1000);
    await page.getByLabel('Start date (YYYY-MM-DD)').fill(d); await page.getByLabel('Start time (HH:MM, 24 hour)').fill(s); await page.getByLabel('End time (HH:MM, 24 hour)').fill(e);
    await page.getByRole('button',{name:'Save class'}).click(); await page.waitForTimeout(4000);
    log(d+' '+s+': '+(await L.lines(page,/saved|Could not|already|overlap|clash|Studio|class/i,2000)).slice(0,3).join(' | '));
  }
}

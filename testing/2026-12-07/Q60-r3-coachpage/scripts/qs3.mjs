export default async function({page,L,log}){
  await page.reload({waitUntil:'networkidle'}); await L.waitToday(page); await page.waitForTimeout(3000);
  const nm=page.getByLabel('Class name',{exact:true});
  log('form on today: '+await nm.count());
  await nm.fill('q60 Clay Juniors'); await page.getByLabel('Start time today (24-hour)',{exact:true}).fill('16:30');
  await page.getByLabel('First names, one per line',{exact:true}).fill('Ria\nAarav\nKiara\nLi Wei\nDev\nFarid\nEsha');
  await page.getByRole('button',{name:'Create my class'}).click(); await page.waitForTimeout(6000);
  log((await L.text(page,1500)).replace(/\n+/g,' | ').slice(0,500)); await L.shot(page,'setup','07-coach-qs-created');
}

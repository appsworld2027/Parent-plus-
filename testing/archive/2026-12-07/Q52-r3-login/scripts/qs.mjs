export default async function({page,L,log}){
  await page.goto(L.BASE,{waitUntil:'networkidle'}); await L.waitToday(page); await L.menu(page,'Quick start');
  await page.getByLabel('Class name',{exact:true}).fill('Q52 Clay Juniors'); await page.getByLabel('Start time today (24-hour)',{exact:true}).fill('17:30');
  await page.getByLabel('First names, one per line',{exact:true}).fill('Ria Test\nAarav Test\nKiara Test'); await page.getByRole('button',{name:'Create my class',exact:true}).click(); await page.waitForTimeout(6000);
  log((await L.text(page,900)).replace(/\n+/g,' | ')); await L.cshot(page,'recon-qs');
}

export default async function({coach:page,L,log}){
  await page.getByLabel('Class name',{exact:true}).fill('Q56 Clay Juniors'); await page.getByLabel('Start time today (24-hour)',{exact:true}).fill('18:00');
  await page.getByLabel('First names, one per line',{exact:true}).fill('Ria Q56 Test\nAarav Q56 Test\nKiara Q56 Test');
  await page.getByRole('button',{name:'Create my class',exact:true}).click(); await page.waitForTimeout(6000);
  await L.shot(page,'setup','coach-class'); log((await L.text(page,3500)));
}

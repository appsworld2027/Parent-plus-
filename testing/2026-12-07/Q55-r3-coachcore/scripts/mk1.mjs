export default async function({page,L,log}){
  await page.getByLabel('Class name',{exact:true}).fill('Clay Juniors');
  await page.getByLabel('Start time today (24-hour)',{exact:true}).fill('09:00');
  await page.getByLabel('First names, one per line',{exact:true}).fill('Ria Test\nAarav Test\nKiara Test');
  await page.getByRole('button',{name:'Create my class',exact:true}).click();
  await page.waitForTimeout(6000);
  log((await L.text(page,2500)).slice(0,1500));
  await L.shot(page,'q55-setup','03-class');
}

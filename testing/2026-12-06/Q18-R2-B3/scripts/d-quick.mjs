export default async function(S,log){ const L=S.L,page=S.pages.owner.page; await L.home(page); await L.settle(page);
  await page.getByLabel('Class name').fill('Q42 Art Sunday'); await page.getByLabel('Start time today').fill('07:00');
  await page.getByLabel('Children names').fill('Ria Test\nAarav Test\nKiara Test');
  await page.getByRole('button',{name:'Create my class'}).click(); await page.waitForTimeout(7000); log('QUICK',(await L.texts(page,400))); }

export default async function({page,L,log,q}){
  await page.getByRole('checkbox',{name:'I reviewed the feedback, recipients and media'}).click(); await page.waitForTimeout(500);
  await page.getByRole('button',{name:'Share approved feedback to Parent'}).click(); await page.waitForTimeout(6000);
  log((await L.text(page,6000)).split('\n').filter(l=>/shared|Shared|handoff|Parent|sent|held/i.test(l)).slice(0,10).join(' | ')); await L.shot(page,'FIX-404','07-shared');
}

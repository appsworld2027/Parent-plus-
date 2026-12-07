export default async function({page,L,log}){
  await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(1500);
  await page.getByRole('button',{name:'View profile for Ria Test',exact:true}).click(); await page.waitForTimeout(2500);
  log(await L.text(page,1800)); log(JSON.stringify(await L.buttons(page))); await L.shot(page,'setup','profile');
}

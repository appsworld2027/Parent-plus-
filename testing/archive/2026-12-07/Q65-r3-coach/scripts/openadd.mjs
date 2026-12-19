export default async function({page,L,log,q}){
  await page.getByRole('tab',{name:'Schedule',exact:true}).click(); await page.waitForTimeout(2000);
  await page.getByRole('button',{name:'Add a class',exact:true}).click(); await page.waitForTimeout(1500);
  log(await L.text(page,1500));
}

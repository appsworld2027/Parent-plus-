export default async function({page,L,log,q}){
  { const b=page.getByRole('button',{name:'Back to classes',exact:true}); if(await b.count()){ await b.click(); await page.waitForTimeout(1500);} }
  await page.getByRole('tab',{name:'Schedule',exact:true}).click(); await page.waitForTimeout(2000);
  await page.getByRole('button',{name:'Add a class',exact:true}).click(); await page.waitForTimeout(1500); log('form open');
}

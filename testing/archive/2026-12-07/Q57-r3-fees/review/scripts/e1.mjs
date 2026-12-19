export default async function({page,L,log}){
  await page.getByRole('tab',{name:'Students',exact:true}).click({force:true}); await page.waitForTimeout(2000);
  const bk=page.getByRole('button',{name:'Back to students',exact:true}); if(await bk.count()) await bk.first().click().catch(()=>{});
  await page.getByRole('button',{name:'View profile for Nia Test',exact:true}).click(); await page.waitForTimeout(2500);
  log(JSON.stringify(await L.buttons(page)));
}

export default async function({page,L,log,q}){
  await page.getByRole('tab',{name:'Today',exact:true}).click().catch(()=>{});
  await page.getByRole('button',{name:/^Menu/}).first().click(); await page.waitForTimeout(1000); await page.getByText('Staff and roles',{exact:true}).first().click();
  await page.getByLabel('Staff email',{exact:true}).waitFor({timeout:60000}); await page.waitForTimeout(2000);
  log(JSON.stringify((await L.buttons(page)).filter(b=>/assistant|Assistant|Add|day|Batch|email/i.test(b))));
}

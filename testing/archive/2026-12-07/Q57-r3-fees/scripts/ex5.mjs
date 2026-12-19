export default async function({page,L,log}){
  await page.getByRole('tab',{name:'Fees',exact:true}).click(); await page.waitForTimeout(3000);
  await page.getByRole('button',{name:/Open invoice for Aarav Test/}).first().click(); await page.waitForTimeout(2500);
  await page.getByRole('button',{name:'Record manual payment',exact:true}).click(); await page.waitForTimeout(1500);
  log(JSON.stringify(await L.buttons(page)));
  await page.getByLabel('Amount received (₹)').fill('500');
  await page.getByRole('button',{name:/Review/}).first().click(); await page.waitForTimeout(1500);
  log((await L.text(page,1500)).replace(/\n/g,' | ').slice(-600)); await L.shot(page,'setup','pay-confirm');
  await page.getByRole('button',{name:/Confirm fee save/}).click(); await page.waitForTimeout(4500);
  log((await L.text(page,2500)).replace(/\n/g,' | ')); log(JSON.stringify(await L.buttons(page))); await L.shot(page,'setup','after-pay');
}

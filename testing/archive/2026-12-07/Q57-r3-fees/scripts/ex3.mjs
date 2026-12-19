export default async function({page,L,log}){
  await page.getByRole('tab',{name:'Fees',exact:true}).click(); await page.waitForTimeout(3000);
  await page.getByRole('button',{name:'Create monthly invoices',exact:true}).click(); await page.waitForTimeout(2000);
  log((await L.text(page,2000)).replace(/\n/g,' | ')); log(JSON.stringify(await L.buttons(page))); await L.shot(page,'setup','create-inv');
  await page.getByRole('button',{name:'Back to fees',exact:true}).first().click().catch(()=>{});
  await page.getByRole('button',{name:'Record fee for Aarav Test'}).click(); await page.waitForTimeout(2000);
  log((await L.text(page,1500)).replace(/\n/g,' | ')); log(JSON.stringify(await L.buttons(page))); await L.shot(page,'setup','record-fee');
}

export default async function({page,L,log}){
  await page.reload({waitUntil:'networkidle'}); await page.getByRole('tab',{name:'Fees',exact:true}).click(); await page.waitForTimeout(3000);
  await page.getByRole('button',{name:'Create monthly invoices',exact:true}).click(); await page.waitForTimeout(1500);
  await page.getByRole('button',{name:'Dec',exact:true}).click(); await page.waitForTimeout(1500);
  await page.getByRole('button',{name:'Create these invoices',exact:true}).click(); await page.waitForTimeout(1500);
  log((await L.text(page,600)).replace(/\n/g,' | ').slice(-300)); await L.shot(page,'setup','confirm-create');
  await page.getByRole('button',{name:/Confirm fee save/}).click(); await page.waitForTimeout(5000);
  log((await L.text(page,1800)).replace(/\n/g,' | ')); 
  await L.shot(page,'setup','after-create');
  const b=page.getByRole('button',{name:/Open invoice for Aarav Test/}); log('open btn count '+await b.count());
  await b.first().click(); await page.waitForTimeout(2500);
  log((await L.text(page,2200)).replace(/\n/g,' | ')); log(JSON.stringify(await L.buttons(page))); await L.shot(page,'setup','invoice-detail');
}

export default async function({page,L,log}){
  await page.reload({waitUntil:'networkidle'}); await L.openFees(page); await page.waitForTimeout(2000);
  await page.getByRole('button',{name:'Create monthly invoices',exact:true}).click(); await page.waitForTimeout(8000);
  log('default: '+(await L.text(page,900)).replace(/\n/g,' | ').slice(60,330));
  await page.getByRole('button',{name:'Jan',exact:true}).click(); await page.waitForTimeout(10000); log('JAN '+(await L.text(page,900)).replace(/\n/g,' | ').slice(60,330)); await L.shot(page,'core-fees-X-005','jan-chip');
  await page.getByRole('button',{name:'Feb',exact:true}).click(); await page.waitForTimeout(6000);
  await page.getByRole('button',{name:'Jan',exact:true}).click(); await page.waitForTimeout(10000); log('JAN2 '+(await L.text(page,900)).replace(/\n/g,' | ').slice(60,330));
}

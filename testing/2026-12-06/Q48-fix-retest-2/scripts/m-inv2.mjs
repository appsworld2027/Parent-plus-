export default async function({page,L,log}){
  await page.getByRole('tab',{name:'Fees',exact:true}).click(); await page.waitForTimeout(3000);
  await page.getByRole('button',{name:'Create monthly invoices'}).click(); await page.waitForTimeout(2000);
  await page.getByRole('button',{name:'Dec',exact:true}).click(); await page.waitForTimeout(1500);
  await page.getByRole('button',{name:'Create these invoices'}).click(); await page.waitForTimeout(1500);
  log((await L.text(page,2500)).split('\n').filter(l=>/invoices for/.test(l)).join('|'));
  await page.getByRole('button',{name:'Confirm fee save'}).click(); await page.waitForTimeout(5000);
  log((await L.text(page,2500)).split('\n').slice(5,30).join(' | '));
}

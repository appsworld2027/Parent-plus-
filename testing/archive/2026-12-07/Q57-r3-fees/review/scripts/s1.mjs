export default async function({page,L,log}){
  await page.getByRole('tab',{name:'Fees',exact:true}).click(); await page.waitForTimeout(2500);
  await page.getByRole('button',{name:'Create monthly invoices',exact:true}).click(); await page.waitForTimeout(4000);
  log(JSON.stringify(await L.buttons(page)));
  log((await L.text(page,800)).replace(/\n/g,' | '));
  await L.shot(page,'core-fees-X-005','R01-01-create-open');
  // retap currently selected month chip
  const chips=await page.locator('button').evaluateAll(es=>es.filter(e=>/^(Nov|Dec|Jan|Feb)$/.test(e.innerText.trim())).map(e=>e.innerText.trim()+':'+e.getAttribute('aria-pressed')+':'+e.className.slice(0,0)));
  log('chips '+chips);
  await page.getByRole('button',{name:'Dec',exact:true}).click(); await page.waitForTimeout(4000);
  log('after Dec: '+(await L.text(page,500)).replace(/\n/g,' | '));
  await page.getByRole('button',{name:'Dec',exact:true}).click(); await page.waitForTimeout(25000);
  log('after retap Dec +25s: '+(await L.text(page,500)).replace(/\n/g,' | '));
  await L.shot(page,'core-fees-X-005','R01-02-retap-dec');
}

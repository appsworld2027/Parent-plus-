export default async function({page,L,log}){
  await page.reload({waitUntil:'networkidle'}); await L.openFees(page); await page.waitForTimeout(2000);
  await page.getByRole('button',{name:'Create monthly invoices',exact:true}).click(); await page.waitForTimeout(8000);
  const sel=await page.evaluate(()=>[...document.querySelectorAll('button')].filter(b=>/^(Dec|Jan|Feb)$/.test(b.textContent.trim())).map(b=>b.textContent.trim()+':'+(b.getAttribute('aria-pressed')||b.getAttribute('aria-selected')||b.getAttribute('aria-current')||'-')));
  log('chips '+JSON.stringify(sel));
  await page.getByRole('button',{name:'Feb',exact:true}).click(); await page.waitForTimeout(6000); log('FEB '+(await L.text(page,500)).replace(/\n/g,' | ').slice(60,200));
  await page.getByRole('button',{name:'Feb',exact:true}).click(); await page.waitForTimeout(10000); log('FEB again (already selected) '+(await L.text(page,500)).replace(/\n/g,' | ').slice(60,220)); await L.shot(page,'core-fees-X-005','retap-selected-month-stuck');
}

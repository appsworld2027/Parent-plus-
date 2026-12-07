export default async function({page,L,log}){
  await page.getByRole('tab',{name:'Fees',exact:true}).click(); await page.waitForTimeout(3000);
  await page.getByRole('button',{name:'Create monthly invoices'}).click(); await page.waitForTimeout(2000);
  log(await L.text(page,1800));
  log(JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('input,select,button')].filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||e.placeholder||e.innerText).trim().slice(0,50)))));
}

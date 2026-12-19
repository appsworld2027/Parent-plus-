export default async function({page,L,log}){
  await page.getByRole('tab',{name:'Schedule',exact:true}).click(); await page.waitForTimeout(2500);
  log(await L.text(page,2000));
  await page.getByRole('button',{name:'Add a class'}).click(); await page.waitForTimeout(1500);
  log(JSON.stringify(await page.locator('input,textarea,select,button,[role=checkbox],[role=radio]').evaluateAll(es=>es.filter(e=>e.offsetParent).map(e=>e.tagName+':'+(e.getAttribute('aria-label')||e.innerText).trim().slice(0,40)+(e.value?'='+e.value:'')))));
}

export default async function({page,L,log,q}){
  await page.getByRole('button',{name:'Repeating schedule',exact:true}).click(); await page.waitForTimeout(1500);
  await page.getByLabel('Batch for the repeating schedule',{exact:true}).selectOption({label:'Clay Juniors'}); await page.waitForTimeout(2500);
  log((await L.text(page,6000)).split('\n').slice(0,70).join(' | ')); log(JSON.stringify(await page.locator('input,select,button').evaluateAll(es=>es.filter(e=>e.offsetParent).map(e=>e.tagName+':'+(e.getAttribute('aria-label')||e.innerText).trim().slice(0,40)+(e.value?'='+e.value:'')))));
}

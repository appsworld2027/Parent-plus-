export default async function({page,L,log,q}){
  log(JSON.stringify(await page.locator('[role=radio],[role=checkbox]').evaluateAll(es=>es.map(e=>e.getAttribute('aria-label')+':'+e.getAttribute('aria-checked')))));
  await page.getByLabel('Role Admin',{exact:true}).click(); await page.waitForTimeout(800);
  log(JSON.stringify(await page.locator('[role=radio],[role=checkbox]').evaluateAll(es=>es.map(e=>e.getAttribute('aria-label')+':'+e.getAttribute('aria-checked')))));
  await page.getByLabel('Role Coach',{exact:true}).click(); await page.waitForTimeout(800);
  await page.getByLabel('Batch Clay Juniors',{exact:true}).click(); await page.waitForTimeout(800);
  log(JSON.stringify(await page.locator('[role=radio],[role=checkbox]').evaluateAll(es=>es.map(e=>e.getAttribute('aria-label')+':'+e.getAttribute('aria-checked')))));
  await L.shot(page,'setup-staff','04-form');
}

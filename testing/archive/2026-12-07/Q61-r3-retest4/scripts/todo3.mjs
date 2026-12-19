export default async function({page,L,log}){
  const id='core-parent-workspace-X-002';
  await page.reload({waitUntil:'networkidle'}); await page.waitForTimeout(5000);
  await page.getByRole('button',{name:'Add',exact:true}).nth(1).click(); await page.waitForTimeout(1500);
  log('fields: '+JSON.stringify(await page.locator('input,textarea,select').evaluateAll(es=>es.filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||e.placeholder||e.tagName)))));
  log((await L.text(page,2500)).split('\n').slice(0,25).join(' | '));
}

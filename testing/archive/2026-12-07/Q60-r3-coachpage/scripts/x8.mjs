export default async function({page,L,log}){
  await page.reload({waitUntil:'networkidle'}); await L.waitToday(page);
  await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(4000);
  log((await L.text(page,1800)).replace(/\n+/g,' | ')); log((await page.locator('input,textarea,button,[role=checkbox]').evaluateAll(es=>es.filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||e.innerText||e.placeholder||'').trim().slice(0,40)+(e.disabled?'(disabled)':'')))).join(' ; '));
}

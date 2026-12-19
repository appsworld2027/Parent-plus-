export default async function({page,L,log}){
  await page.getByRole('button',{name:'Add a student',exact:true}).click(); await page.waitForTimeout(1200);
  log((await page.locator('input,textarea,button,[role=checkbox]').evaluateAll(es=>es.filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||e.innerText||e.placeholder||'').trim().slice(0,40)+(e.disabled?'(disabled)':'')))).join(' ; '));
}

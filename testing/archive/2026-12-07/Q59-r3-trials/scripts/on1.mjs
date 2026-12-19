export default async function({page,L,log}){
  log((await L.text(page,800)).replace(/\n+/g,' | ')); log((await page.locator('button,input,textarea,[role=radio]').evaluateAll(es=>es.filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||e.innerText||e.placeholder||'').trim().slice(0,40)))).join(' | '));
}

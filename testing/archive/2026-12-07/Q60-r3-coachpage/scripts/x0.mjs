export default async function({page,L,log}){
  log('url',page.url()); log((await L.text(page,2500)).replace(/\n+/g,' | '));
  log('buttons',(await page.locator('[role=tab],button').evaluateAll(es=>es.filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||e.innerText||'').trim().slice(0,30)))).join(' ; '));
  await L.shot(page,'setup','02-coach-today');
}

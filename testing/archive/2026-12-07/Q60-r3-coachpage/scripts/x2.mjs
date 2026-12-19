export default async function({page,L,log}){
  await L.menu(page,'My Class Page'); await page.waitForTimeout(2500);
  log((await L.text(page,3500)).replace(/\n+/g,' | '));
  log('inputs',(await page.locator('input,textarea,button').evaluateAll(es=>es.filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||e.innerText||e.placeholder||'').trim().slice(0,30)))).join(' ; '));
  await L.shot(page,'setup','04-classpage');
}

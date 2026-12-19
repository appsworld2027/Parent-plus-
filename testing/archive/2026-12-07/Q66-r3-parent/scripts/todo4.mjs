export default async function({page,L,log}){
  log(JSON.stringify(await page.locator('[aria-label],input,textarea').evaluateAll(es=>es.filter(e=>e.offsetParent&&/INPUT|TEXTAREA/.test(e.tagName)||/Close Parent form|Save family/.test(e.getAttribute('aria-label')||'')).map(e=>e.tagName+':'+(e.getAttribute('aria-label')||e.placeholder||'')+':'+e.type))));
  await L.shot(page,'core-parent-workspace-X-002','03b-todo-form');
}

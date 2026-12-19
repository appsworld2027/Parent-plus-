export default async function({page,L,log}){
  await page.getByRole('button',{name:/Open attendance for Clay Juniors at 16:0/}).click(); await page.waitForTimeout(4000);
  await L.shot(page,'att','01'); log(await L.text(page,2500));
  log(JSON.stringify(await page.locator('button,[role=checkbox],[role=radio]').evaluateAll(es=>es.filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||e.innerText).trim().slice(0,40)))));
}

export default async function({page,L,log}){
  await page.getByRole('button',{name:/Open attendance for Clay Juniors at 16:0/}).click(); await page.waitForTimeout(3500);
  await page.getByRole('button',{name:'Mark all present'}).click(); await page.waitForTimeout(800);
  await page.getByRole('button',{name:'Save attendance to class'}).click(); await page.waitForTimeout(5000);
  await L.shot(page,'att','02-saved'); log(await L.text(page,2500));
  log(JSON.stringify(await page.locator('button,input,textarea').evaluateAll(es=>es.filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||e.innerText).trim().slice(0,40)))));
}

export default async function({page,L,log}){
  await page.getByRole('tab',{name:'Fees',exact:true}).click(); await page.waitForTimeout(3000);
  log(await L.text(page,2500));
  log(JSON.stringify(await page.locator('button,[role=button],input').evaluateAll(es=>es.filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||e.innerText).trim().slice(0,40)))));
}

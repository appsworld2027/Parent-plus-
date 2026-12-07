export default async function({page,L,log}){
  await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(2000);
  await page.getByRole('button',{name:'Batches',exact:true}).click(); await page.waitForTimeout(1500);
  await page.getByRole('button',{name:/Open batch Clay Juniors/}).first().click().catch(()=>log('no open batch')); await page.waitForTimeout(3000);
  const t=await L.text(page,6000); const i=t.indexOf('Venue and rent'); log(t.slice(i,i+500).replace(/\n/g,' | '));
  log(JSON.stringify(await page.locator('input,textarea').evaluateAll(es=>es.filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||e.placeholder||'?').slice(0,50)))));
}

export default async function({page,L,log}){
  await page.getByLabel('Batch name',{exact:true}).fill('q59 Trials Batch'); await page.getByLabel('Room or location',{exact:true}).fill('q59 Hall');
  await page.getByRole('button',{name:'Save batch',exact:true}).click(); await page.waitForTimeout(3500);
  log((await L.text(page,1500)).replace(/\n+/g,' | '));
  log((await page.locator('button,[role=tab],input,textarea').evaluateAll(es=>es.filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||e.innerText||e.placeholder||'').trim().slice(0,40)))).join(' | '));
}

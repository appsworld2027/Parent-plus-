const {sess,tab}=await import('./s.mjs?'+Date.now());
export default async function(env){ const {L,log}=env; const {page}=await sess(env,'coach');
  await tab(page,'Schedule'); await page.getByRole('button',{name:'Add a class'}).click(); await page.waitForTimeout(2000);
  log(JSON.stringify(await page.locator('input,textarea,select,button,[role=checkbox],[role=radio]').evaluateAll(es=>es.filter(e=>e.offsetParent).map(e=>e.tagName+':'+(e.getAttribute('aria-label')||e.innerText||e.placeholder||'').trim().slice(0,40)+(e.value?'='+e.value:'')))).slice(0,1500));
}

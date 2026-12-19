export default async function(S,log){ const L=S.L,page=S.pages.owner.page; await L.home(page);
 await page.getByRole('tab',{name:/Post/}).click(); await L.settle(page); await page.waitForTimeout(2000);
 log(await L.texts(page,5000)); log('INPUTS',JSON.stringify(await page.locator('input,textarea,select').evaluateAll(es=>es.map(e=>[e.tagName,e.getAttribute('aria-label'),e.placeholder])))); log('BTN',JSON.stringify(await page.getByRole('button').evaluateAll(b=>b.map(x=>x.getAttribute('aria-label')||x.innerText)))); await L.shot(page,'Q42-explore','03-post'); }

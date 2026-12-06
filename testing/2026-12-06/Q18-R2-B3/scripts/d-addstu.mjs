export default async function(S,log){ const L=S.L,page=S.pages.owner.page; await L.home(page);
 await page.getByRole('tab',{name:/Students/}).click(); await L.settle(page); await page.waitForTimeout(1500);
 await page.getByRole('button',{name:'Add a student'}).click(); await page.waitForTimeout(2000);
 log(await L.texts(page,2500)); log(JSON.stringify(await page.locator('input,textarea,select').evaluateAll(es=>es.map(e=>[e.tagName,e.getAttribute('aria-label'),e.placeholder,e.value])))); await L.shot(page,'Q42-explore','02-add-student'); }

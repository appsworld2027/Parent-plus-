export default async function({page,L,log}){
  await page.goto(L.BASE+'/c/1173551a3af8455e9af59a40311684668ccc2664eba44f4085463f4b74b5f80c',{waitUntil:'networkidle'}); await page.waitForTimeout(4000);
  await page.getByRole('button',{name:'Ask for a trial in Pinch pots'}).click(); await page.waitForTimeout(1500);
  await L.shot(page,'QA-DEF-2407','02-trial-form'); log(await L.text(page,4000)); log(JSON.stringify(await page.locator('input,textarea,select,button,[role=button],[role=radio],[role=checkbox]').evaluateAll(es=>es.filter(e=>e.offsetParent).map(e=>e.tagName+':'+(e.getAttribute('aria-label')||e.innerText||e.getAttribute('placeholder')||'').trim().slice(0,60)))));
}

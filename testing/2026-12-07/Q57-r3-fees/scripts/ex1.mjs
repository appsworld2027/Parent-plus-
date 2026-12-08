export default async function({page,L,log}){
  await page.goto(L.BASE,{waitUntil:'networkidle'}); await page.waitForTimeout(3000); log(await L.text(page,800)); await L.shot(page,'setup','ex1');
}

export default async function({page,L,log}){
  await page.goto(L.BASE,{waitUntil:'networkidle'}); await L.waitToday(page);
  await page.getByRole('button',{name:/^Menu/}).first().click(); await page.waitForTimeout(1200);
  log((await L.text(page,2500)).replace(/\n+/g,' | ')); await L.shot(page,'recon','05-menu');
}

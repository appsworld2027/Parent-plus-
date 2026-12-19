export default async function({page,L,log}){
  await page.goto(L.BASE,{waitUntil:'networkidle'}); await L.waitToday(page); await page.getByRole('tab',{name:'Schedule',exact:true}).click(); await page.waitForTimeout(2500);
  log((await L.btns(page)).join(' / '));
  await page.getByRole('button',{name:/Add a class/}).first().click().catch(()=>{}); await page.waitForTimeout(1500); log((await L.btns(page)).join(' / ')); log((await L.text(page,1500)).replace(/\n+/g,' | ')); await L.cshot(page,'recon-addclass');
}

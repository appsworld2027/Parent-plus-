export default async function({page,L,log}){
  const out=(k,v)=>log(`${k}: ${v}`); const sw=s=>s.replace(/\n+/g,' | ');
  await page.goto(L.BASE,{waitUntil:'networkidle'}); await L.waitToday(page); let hits=0;
  await page.route('**/rest/v1/academy_holidays**',r=>{ hits++; r.request().method()==='GET'?r.fulfill({status:500,contentType:'application/json',body:'{"message":"boom"}'}):r.continue(); });
  await L.menu(page,'Settings and account'); for(const s of [3,10,25]){ await page.waitForTimeout(s===3?3000:s===10?7000:15000); out('hd-after-'+s+'s',`hits=${hits} `+sw(await L.text(page,700)).slice(sw(await L.text(page,700)).indexOf('Your holidays'),sw(await L.text(page,700)).indexOf('Your holidays')+120)); }
  out('try-again-buttons',await page.getByRole('button',{name:/try again|retry/i}).count()); await L.cshot(page,'hd5-loadfail25s');
  await page.unroute('**/rest/v1/academy_holidays**');
}

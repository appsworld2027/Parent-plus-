export default async function({page,L,log,newCtx}){
  const sw=s=>s.replace(/\n+/g,' | '); const out=(k,v)=>log(`${k}: ${v}`); const A=L.acct();
  await page.goto(L.BASE,{waitUntil:'networkidle'}); await L.waitToday(page); await L.menu(page,'Staff and roles');
  await page.getByRole('button',{name:/^Remove qa-r3-q52-staff/}).click(); await page.waitForTimeout(1500); out('after-click',(await L.btns(page)).join(' / ')); await L.cshot(page,'st-remove-confirm'); out('txt',sw((await L.text(page,1800))).slice(300,900));
}

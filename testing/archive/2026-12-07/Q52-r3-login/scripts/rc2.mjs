export default async function({page,L,log,q}){
  await page.goto(L.BASE,{waitUntil:'networkidle'}); await L.waitToday(page);
  for(const it of (q.get('items')||'').split('|')){ await L.menu(page,it); log('=== '+it); log((await L.text(page,1800)).replace(/\n+/g,' | ')); log('BTN '+(await L.btns(page)).join(' / ')); await L.shot(page,'recon','06-'+it.replace(/\W/g,'')); }
}

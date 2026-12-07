import * as H from './h5.mjs';
export default async function({coach:page,L,log,q}){ await H.toToday(page); await H.menuItem(page,q.get('i')||'Profile and verification'); await page.waitForTimeout(1500);
  log((await H.text(page,3500)).replace(/\n/g,' | ')); log(JSON.stringify(await H.btns(page))); await H.shot(page,'setup','menu-'+(q.get('n')||'x')); }

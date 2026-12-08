import * as H from './h5.mjs';
export default async function({coach:page,L,log,q}){ await H.toToday(page); await H.menuItem(page,'Staff and roles'); log((await H.text(page,4000)).replace(/\n/g,' | ')); log(JSON.stringify(await H.btns(page))); await H.shot(page,'setup','staff'); }

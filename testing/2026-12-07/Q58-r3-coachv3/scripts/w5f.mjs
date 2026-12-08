import * as H from './h5.mjs';
export default async function({coach:page,L,log,q}){ await H.toToday(page); await H.menuItem(page,'Workshops'); await page.waitForTimeout(2000); log(JSON.stringify((await H.btns(page)).slice(0,40))); const t=await H.text(page,20000); const i=t.indexOf('Q58 Cap1'); log(t.slice(i,i+300).replace(/\n/g,' | ')); }

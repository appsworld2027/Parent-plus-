import {today} from './h.mjs';
export default async function({getPage,L,log}){ const page=await getPage('coach'); await today(page); await page.waitForTimeout(2500);
 log((await L.text(page,2500)).replace(/\n+/g,' | ')); log(JSON.stringify((await L.btns(page)).filter(x=>/attend|class/i.test(x)))); await L.shot(page,'a0','today');
 await page.getByRole('button',{name:/Open attendance for Weekday U14 at 19:00/}).click(); await page.waitForTimeout(4000);
 log('--- 19:00 ---'+(await L.text(page,2500)).replace(/\n+/g,' | ')); log(JSON.stringify(await L.btns(page))); await L.shot(page,'a0','future-class'); }

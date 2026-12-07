import {goStudents} from './h.mjs';
export default async function({getPage,L,log}){ const page=await getPage('coach'); await goStudents(page);
 await page.getByRole('button',{name:'View profile for Ria Test',exact:true}).click(); await page.waitForTimeout(3000);
 log((await L.text(page,3500)).replace(/\n+/g,' | ')); log(JSON.stringify(await L.btns(page))); await L.shot(page,'p1','profile'); }

import {discard} from './h.mjs';
export default async function({getPage,L,log}){ const page=await getPage('coach'); await discard(page);
 const bk=page.getByRole('button',{name:'Back to classes',exact:true}); if(await bk.count()){ await bk.click(); await page.waitForTimeout(500); await discard(page);}
 await page.getByRole('tab',{name:'Schedule',exact:true}).click(); await page.waitForTimeout(1500);
 await page.getByText('Sun, 6 Dec',{exact:true}).first().click(); await page.waitForTimeout(1500);
 log((await L.text(page,1800)).replace(/\n+/g,' | ')); log(JSON.stringify(await L.btns(page))); await L.shot(page,'a1','sched-6dec'); }

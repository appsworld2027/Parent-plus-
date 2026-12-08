import {today,discard} from './h.mjs';
export default async function({getPage,L,log}){ const page=await getPage('coach'); 
 const bk=page.getByRole('button',{name:'Back to classes',exact:true}); if(await bk.count()){ await bk.click(); await page.waitForTimeout(500); await discard(page);}
 await today(page); await page.getByRole('button',{name:/Open attendance for Weekday U14 at 16:00/}).click(); await page.waitForTimeout(3500);
 log(await page.locator('body').ariaSnapshot().then(s=>s.split('\n').slice(8,40).join('\n'))); }

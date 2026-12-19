import * as H from './h4.mjs';
export * from './h4.mjs';
export async function freshPost(page){ await page.reload({waitUntil:'networkidle'}); for(let i=0;i<3;i++){ if(await page.getByRole('tab',{name:'Today',exact:true}).count()) break; await page.getByRole('button',{name:'Retry',exact:true}).click({timeout:2000}).catch(()=>{}); await page.waitForTimeout(5000); }
  await H.tab(page,'Post'); const d=page.getByRole('button',{name:'Discard device observation draft'}); if(await d.count()){ await d.click(); await page.getByRole('button',{name:'Remove device draft'}).click(); await page.waitForTimeout(800); } }
export const flash=async(page)=> (await H.text(page,15000)).split('\n').filter(l=>/needs attention|Reference:|Choose|Select|Enter|Use up|Write|required|could not|Recorded|Draft saved|characters|Review the/i.test(l)).slice(0,5).join(' | ');

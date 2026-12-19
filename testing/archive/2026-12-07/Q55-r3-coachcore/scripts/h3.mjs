import {discard} from './h.mjs';
export async function mkClass(page,date,s,e,batch='Clay Juniors'){
  await discard(page); await page.getByRole('tab',{name:'Schedule',exact:true}).click(); await page.waitForTimeout(1500);
  const bk=page.getByRole('button',{name:'Back to classes',exact:true}); if(await bk.count()){ await bk.click(); await page.waitForTimeout(500); await discard(page);}
  await page.getByRole('button',{name:'Add a class'}).click(); await page.waitForTimeout(900);
  await page.getByLabel('Class batch',{exact:true}).selectOption({label:batch});
  await page.getByLabel('Start date (YYYY-MM-DD)').fill(date); await page.getByLabel('Start time (HH:MM, 24 hour)').fill(s); await page.getByLabel('End time (HH:MM, 24 hour)').fill(e);
  await page.getByRole('button',{name:'Save class'}).click(); await page.waitForTimeout(3500);
  return (await page.locator('body').innerText()).split('\n').filter(l=>/saved|error|could not|already|past|Please|required|overlap/i.test(l)).join(' / ');
}

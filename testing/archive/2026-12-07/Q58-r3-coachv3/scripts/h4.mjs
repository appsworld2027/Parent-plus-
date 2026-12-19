import * as H from './h3.mjs';
export * from './h3.mjs';
export async function menuItem(page,item,exact=true){ await page.getByRole('button',{name:/^Menu/}).first().click(); await page.waitForTimeout(1200); await page.getByText(item,{exact}).first().click(); await page.waitForTimeout(2500); }
export async function toToday(page){ await page.getByRole('button',{name:'Go back'}).click({timeout:1000}).catch(()=>{}); await page.getByRole('tab',{name:'Today',exact:true}).click().catch(()=>{}); await page.waitForTimeout(1500); }

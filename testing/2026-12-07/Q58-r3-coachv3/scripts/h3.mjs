import * as H from './h2.mjs';
export * from './h2.mjs';
export async function students(page){ await page.getByRole('button',{name:'Back to students'}).click({timeout:1500}).catch(()=>{}); await page.waitForTimeout(800); await H.tab(page,'Students'); const sb=page.getByRole('button',{name:'Students',exact:true}); if(await sb.count()) await sb.click().catch(()=>{}); await page.waitForTimeout(800); }
export async function profile(page,kid){ await students(page); await page.getByRole('button',{name:'View profile for '+kid,exact:true}).click(); await page.waitForTimeout(2500); }

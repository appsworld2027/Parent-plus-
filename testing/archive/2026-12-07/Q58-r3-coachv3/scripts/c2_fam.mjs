import * as H from './h5.mjs';
export default async function({pages,L,log,q}){ const page=pages.coach2; await H.toToday(page); await H.waitNeeds(page); await page.getByRole('button',{name:/Open Families/}).first().click().catch(async()=>{ await H.menuItem(page,'Families'); }); await page.waitForTimeout(4000);
  const t=await H.text(page,3000); log(t.replace(/\n/g,' | ').slice(60,900)); await H.shot(page,'coach-w1-families-SC-015','02-coach2-families-0-of-2'); await H.shot(page,'coach-w1-families-SC-020','01-row190-families'); }

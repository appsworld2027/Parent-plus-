import * as H from './h2.mjs';
export default async function({pages,L,log}){ const page=pages.coach2;
  await H.tab(page,'Post');
  await page.getByRole('button',{name:'Start a new update'}).click().catch(()=>{}); await page.waitForTimeout(800);
  await page.getByLabel('Feedback batch').selectOption({label:'Q58 Solo Batch'}); await page.waitForTimeout(1500);
  log((await H.text(page,2500)).replace(/\n/g,' | ')); log(JSON.stringify(await H.btns(page))); await H.shot(page,'setup','post-batch');
}

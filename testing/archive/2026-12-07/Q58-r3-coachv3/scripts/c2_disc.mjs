import * as H from './h5.mjs';
export default async function({pages,L,log,q}){ const page=pages.coach2; await page.getByRole('button',{name:'‹ All families'}).click({timeout:1500}).catch(()=>{}); await page.waitForTimeout(1500);
  log((await H.text(page,3000)).replace(/\n/g,' | ').slice(60,600)); log(JSON.stringify((await H.btns(page)).slice(0,10)));
  await page.getByRole('button',{name:/Open Ria Q58 Test's family/}).click(); await page.waitForTimeout(2500); const t=await H.text(page,6000); log('detail: '+t.replace(/\n/g,' | ').slice(60,900)); log(JSON.stringify((await H.btns(page)).filter(b=>/sees|disconnect|keep/i.test(b)))); await H.shot(page,'coach-w1-families-SC-018','01-connected-family-detail'); }

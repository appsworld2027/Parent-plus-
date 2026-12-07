import * as H from './h4.mjs';
export default async function({coach:page,L,log,q}){ await page.waitForTimeout(3000);
  const t=await H.text(page,3500); log(t.replace(/\n/g,' | ').slice(0,1700)); await H.shot(page,'coach-w1-families-SC-014','01-coach-families'); await H.shot(page,'coach-w1-families-SC-015','01-families-held-note');
  log(JSON.stringify((await H.btns(page)).slice(0,30)));}

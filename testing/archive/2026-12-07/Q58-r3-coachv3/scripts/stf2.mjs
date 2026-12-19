import * as H from './h5.mjs';
export default async function({coach:page,L,log,q}){ await page.waitForTimeout(500); const t=await H.text(page,6000); log(t.split('\n').filter(l=>/added|could not|staff|invite|assistant|@/i.test(l)).slice(0,10).join(' | ')); await H.shot(page,'setup','staff-after'); }

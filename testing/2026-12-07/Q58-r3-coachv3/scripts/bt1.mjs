import * as H from './h5.mjs';
export default async function({coach:page,L,log,q}){ await H.students(page); await page.getByRole('button',{name:'Batches',exact:true}).click().catch(()=>{}); await page.waitForTimeout(1500); log((await H.text(page,2500)).replace(/\n/g,' | ')); log(JSON.stringify(await H.btns(page))); await H.shot(page,'setup','batches'); }

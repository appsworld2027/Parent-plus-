import * as H from './h5.mjs';
export default async function({coach:page,L,log,q}){ await page.getByRole('button',{name:'Create a batch',exact:true}).click(); await page.waitForTimeout(1200); log(JSON.stringify(await H.btns(page))); log((await H.text(page,2500)).replace(/\n/g,' | ').slice(0,900)); }

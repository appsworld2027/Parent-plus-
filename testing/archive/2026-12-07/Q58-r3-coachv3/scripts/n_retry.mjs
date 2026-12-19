import * as H from './h3.mjs';
export default async function({coach:page,L,log,q}){ for(let i=0;i<3;i++){ await page.getByRole('button',{name:'Retry',exact:true}).click({timeout:3000}).catch(()=>{}); await page.waitForTimeout(6000); if(await page.getByRole('tab',{name:'Today',exact:true}).count()) break; } log((await H.text(page,400)).replace(/\n/g,' | ')); }

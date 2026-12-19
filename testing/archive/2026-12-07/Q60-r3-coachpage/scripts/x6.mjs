import {openAtt} from './hh.mjs';
export default async function({page,L,log}){ await openAtt(page,L); log((await L.text(page,3000)).replace(/\n+/g,' | ').slice(0,1500));
 log('kit '+await page.getByText('One-minute class close').count()); log('btn '+(await page.locator('button,[role=radio]').evaluateAll(es=>es.filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||e.innerText).trim().slice(0,40)))).join(' ; ')); }

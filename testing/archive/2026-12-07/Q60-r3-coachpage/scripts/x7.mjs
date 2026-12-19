import {openAtt} from './hh.mjs';
export default async function({page,L,log}){ await openAtt(page,L); await page.waitForTimeout(3000); const k=page.getByTestId('class-close-kit'); log((await k.innerText().catch(()=>'nokit')).replace(/\n+/g,' | ').slice(0,420)); }

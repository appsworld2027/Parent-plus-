import * as H from './h5.mjs';
export default async function({coach:page,L,log,q}){ await H.toToday(page); await H.menuItem(page,'Workshops'); await page.waitForTimeout(2500); const t=await H.text(page,40000); log(t.split('\n').filter(l=>/enrolled|Capacity|Q58|T{20}|99999/.test(l)).map(l=>l.slice(0,100)).join('\n')); await H.shot(page,'coach-w5-tutor-extras-Q7-002','20-workshop-list'); }

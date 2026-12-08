import * as H from './h5.mjs';
export default async function({pages,L,log,q}){ const p=pages[q.get('r')]; await p.reload({waitUntil:'networkidle'}); await p.waitForTimeout(6000); log((await H.text(p,1800)).replace(/\n/g,' | ')); log(JSON.stringify((await H.btns(p)).filter(b=>/Today|Schedule|Post|Students|Fees|Menu/.test(b)))); await H.shot(p,'setup',q.get('r')+'-after-add'); }

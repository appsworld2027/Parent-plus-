import * as H from './h2.mjs';
export default async function({pages,L,log,q}){ const page=pages[q.get('p')||'coach2']; log(page.url()); log((await H.text(page,1500)).replace(/\n/g,' | ')); await H.shot(page,'setup','state'); }

import * as H from './h.mjs';
export default async function({pages,L,log,q}){ const page=pages[q.get('p')||'coach2'];
  await H.tab(page,'Post'); log((await H.text(page,3500)).replace(/\n/g,' | ')); log(JSON.stringify(await H.btns(page))); await H.shot(page,'setup','post-tab'); }

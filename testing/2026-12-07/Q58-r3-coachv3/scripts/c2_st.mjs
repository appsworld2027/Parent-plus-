import * as H from './h5.mjs';
export default async function({pages,log}){ const page=pages.coach2; const t=await H.text(page,8000); log(t.split('\n').filter(l=>/approved|Connected|Approve|Waiting|connection/i.test(l)).slice(0,8).join(' | ')); await H.shot(page,'setup','coach2-state'); }

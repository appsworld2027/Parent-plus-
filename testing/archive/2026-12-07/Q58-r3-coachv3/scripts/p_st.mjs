import * as H from './h5.mjs';
export default async function({parent:page,log}){ log((await H.text(page,1200)).replace(/\n/g,' | ')); await H.shot(page,'setup','parent-state'); }

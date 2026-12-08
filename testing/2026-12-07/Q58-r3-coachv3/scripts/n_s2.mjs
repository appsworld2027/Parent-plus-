import * as H from './h3.mjs';
export default async function({coach:page,L,log,q}){ const t=await H.text(page,9000); const i=t.indexOf('Parent connection'); log(t.slice(i,i+900).replace(/\n/g,' | ')); await H.shot(page,'setup','appr'); }

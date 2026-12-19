import * as H from './h4.mjs';
export default async function({coach:page,L,log,q}){ const t=await H.text(page,15000); const i=t.indexOf('Follow-ups'); log(t.slice(i,i+1200).replace(/\n/g,' | ')); }

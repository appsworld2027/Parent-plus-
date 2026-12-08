import * as H from './h3.mjs';
export default async function({log,pages}){ const p=pages.big; log((await H.text(p,1800)).replace(/\n/g,' | ')); await H.shot(p,'big','now'); }

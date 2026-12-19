import * as H from './h.mjs';
export default async function({S,L,log}){ for(const r of ['coach','parent']){ const p=S[r].page; log(r+': '+(await L.text(p,700)).replace(/\n/g,' | ')); } }

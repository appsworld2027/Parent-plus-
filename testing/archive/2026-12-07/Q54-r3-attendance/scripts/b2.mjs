import {bigPage} from './big.mjs';
export default async function(c){ const {L,log}=c; const p=await bigPage(c,L); for(const s of [10,20,30]){ await p.waitForTimeout(10000); log(s+'s: '+(await L.text(p,600)).replace(/\n+/g,' | ').slice(60,330)); } await L.shot(p,'core-roster-X-039','big-roster-after-30s'); }

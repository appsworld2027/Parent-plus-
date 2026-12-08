import {bigPage} from './big.mjs';
export default async function(c){ const {L,log}=c; const page=await bigPage(c,L); await page.waitForTimeout(6000); const t=await L.text(page,6000); log(t.replace(/\n+/g,' | ').slice(0,3500)); await L.shot(page,'b0','big-today'); }

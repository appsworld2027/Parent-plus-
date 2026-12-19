import * as H from './h.mjs';
export * from './h.mjs';
export async function waitNeeds(page,ms=20000){ const t0=Date.now(); while(Date.now()-t0<ms){ const n=await H.needs(page); if(!/Checking…/.test(n)&&/Needs you/.test(n)) return n; await page.waitForTimeout(500);} return await H.needs(page); }
export async function today(page){ await H.tab(page,'Today'); return waitNeeds(page); }

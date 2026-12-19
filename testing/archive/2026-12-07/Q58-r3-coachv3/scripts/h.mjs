import fs from 'node:fs';
export const SH='/tmp/claude-0/s/934626150196/scratchpad/r3/wt-Q58/testing/2026-12-07/Q58-r3-coachv3/screenshots/';
export async function shot(page,id,step){ const p=`${SH}${id}--${step}.png`; await page.screenshot({path:p}); return p; }
export async function shotAt(page,id,step,txt,{exact=false}={}){ const l=page.getByText(txt,{exact}).first(); await l.evaluate(e=>e.scrollIntoView({block:'center'})).catch(()=>{}); await page.waitForTimeout(400); return shot(page,id,step); }
export const text=async(page,n=6000)=>(await page.locator('body').innerText()).slice(0,n);
export async function needs(page){ const t=await text(page,9000); const i=t.indexOf('Needs you'); return t.slice(i,i+170).replace(/\n/g,' | '); }
export const btns=async(page)=>page.locator('button,[role=button],[role=tab],input,textarea,select,[role=checkbox]').evaluateAll(es=>es.filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||e.innerText||e.getAttribute('placeholder')||'').trim().replace(/\s+/g,' ').slice(0,45)));
export const tab=async(page,n)=>{ await page.getByRole('tab',{name:n,exact:true}).click(); await page.waitForTimeout(1800); await page.getByRole('button',{name:'Dismiss notification'}).click({timeout:800}).catch(()=>{}); };

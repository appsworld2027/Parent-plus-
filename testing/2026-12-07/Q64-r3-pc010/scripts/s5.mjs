import * as C from './common.mjs';
const b=await C.launch(); const ctx=await C.newCtx(b); const page=await ctx.newPage();
await page.goto(C.BASE+'/c/0251d1951d524f65adf4386bfe26c990c0dc21df4cf342a29bc14fd7f47f6ad5',{waitUntil:'networkidle'}); await page.waitForTimeout(3000);
await page.getByRole('button',{name:'Ask for a trial in q59 Trials Batch'}).click(); await page.waitForTimeout(1500);
console.log((await C.text(page,2500)).split('\n').join('|'));
console.log(JSON.stringify(await page.locator('button,input,textarea,[role=button],[role=checkbox]').evaluateAll(es=>es.filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||e.placeholder||e.innerText||'').trim().slice(0,60)))));
await b.close();

import * as C from './common.mjs';
const b=await C.launch(); const ctx=await C.newCtx(b); const page=await ctx.newPage();
await C.signInCoach(page);
await page.getByRole('button',{name:/^Menu/}).first().click(); await page.waitForTimeout(1500);
console.log((await C.text(page,2500)).split('\n').slice(0,40).join('|'));
await b.close();

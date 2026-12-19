import * as C from './common.mjs';
const b=await C.launch(); const ctx=await C.newCtx(b); const page=await ctx.newPage();
await C.signInCoach(page);
await C.menu(page,'My Class Page'); await page.waitForTimeout(3000);
console.log((await C.text(page,3000)).split('\n').join('|'));
console.log(JSON.stringify(await page.locator('button,input,textarea,[role=button]').evaluateAll(es=>es.filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||e.value||e.innerText||'').trim().slice(0,60)))));
await C.shot(page,'setup','02-class-page');
await b.close();

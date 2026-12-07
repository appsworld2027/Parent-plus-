import {browser,page,em,uiSignIn} from './lib.mjs';
const b=await browser(); const p=await page(b); await uiSignIn(p,em('ownerx'));
console.log(await p.locator('input,textarea').evaluateAll(es=>es.map(e=>[e.tagName,e.getAttribute('aria-label'),e.placeholder,e.id,e.type].join('|'))));
await b.close();

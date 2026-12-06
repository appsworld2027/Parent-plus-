import {open,BASE,shot,texts,signin} from './lib.mjs';
const {browser,ctx,page,log}=await open();
await signin(page,process.argv[2]);
console.log(JSON.stringify(await page.locator('input,textarea').evaluateAll(es=>es.map(e=>[e.tagName,e.getAttribute('aria-label'),e.id,e.placeholder]))));
await browser.close();

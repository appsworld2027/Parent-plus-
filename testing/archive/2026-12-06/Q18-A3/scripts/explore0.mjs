import {open,BASE,shot} from './lib.mjs';
const {browser,page}=await open();
await page.goto(BASE,{waitUntil:'networkidle'});
await shot(page,'explore','landing');
console.log((await page.locator('body').innerText()).slice(0,1500));
console.log(await page.getByRole('button').allInnerTexts());
await browser.close();

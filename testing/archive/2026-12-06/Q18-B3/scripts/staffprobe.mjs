import {open,BASE,shot,texts,signin,menu,settle} from './lib.mjs';
const {browser,ctx,page,log}=await open();
await signin(page,process.argv[2]);
await menu(page,'Staff and roles'); console.log('load ms',await settle(page));
console.log((await texts(page)).slice(0,3000));
console.log(JSON.stringify(await page.locator('input,textarea').evaluateAll(es=>es.map(e=>[e.tagName,e.getAttribute('aria-label'),e.placeholder,e.type]))));
console.log(JSON.stringify(await page.getByRole('button').allInnerTexts()));
await shot(page,'staff-roles-Q25','01-staff-with-batch');
console.log(JSON.stringify(log)); await browser.close();

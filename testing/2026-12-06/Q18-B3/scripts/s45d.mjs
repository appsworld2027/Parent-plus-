import {open,BASE,shot,texts,signin,menu} from './lib.mjs';
const {browser,ctx,page,log}=await open();
await signin(page,process.argv[2]);
await menu(page,'Settings and account');
await page.getByText('Settings',{exact:true}).last().click(); await page.waitForTimeout(3500);
console.log((await texts(page)).slice(250,1400));
await shot(page,'account-export-closure-V4-S-45','05-state-after-request');
const b=await page.getByRole('button').allInnerTexts(); console.log(JSON.stringify(b));
console.log(JSON.stringify(log)); await browser.close();

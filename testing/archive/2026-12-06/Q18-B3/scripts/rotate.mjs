import {open,shot,texts,signin,menu} from './lib.mjs';
const NEW=process.env.Q25_NEW_PW; const {browser,page,log}=await open();
await signin(page,process.argv[2]);
await menu(page,'Settings and account'); await page.getByText('Settings',{exact:true}).last().click(); await page.waitForTimeout(2500);
await page.getByLabel('Current password').fill(process.env.Q25_PW); await page.getByLabel('New password').fill(NEW); await page.getByLabel('Confirm password').fill(NEW);
await page.getByRole('button',{name:'Save password'}).click(); await page.waitForTimeout(5000);
console.log((await texts(page)).match(/Change password.*?Sign out of all devices/)?.[0]); await browser.close();

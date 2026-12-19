import {open,BASE,shot,texts,PW} from './lib.mjs';
const {browser,page}=await open();
await page.goto(BASE); await page.getByLabel('Email address').waitFor(); await page.waitForTimeout(2500);
await page.getByLabel('Email address').fill(process.argv[2]); await page.getByLabel('Password',{exact:true}).fill(PW);
await page.getByRole('button',{name:'Sign in',exact:true}).click(); await page.waitForTimeout(10000);
console.log((await texts(page)).slice(0,600)); await shot(page,'staff-roles-V4-S-40','17-assistant-after-removal'); await browser.close();

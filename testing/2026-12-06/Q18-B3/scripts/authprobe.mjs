import {open,BASE,PW} from './lib.mjs';
const {browser,page}=await open();
page.on('requestfailed',r=>console.log('FAILED',r.url().slice(0,120),r.failure()?.errorText));page.on('request',r=>{if(!r.url().includes('vercel.app'))console.log('REQ',r.url().slice(0,120))});page.on('response',async r=>{if(r.url().includes('/auth/v1/'))console.log(r.status(),r.url().replace(/^https:\/\/[^/]+/,''),(await r.text().catch(()=>'')).slice(0,200))});
await page.goto(BASE); await page.getByLabel('Email address').fill(process.argv[2]); await page.getByLabel('Password',{exact:true}).fill(PW);
await page.getByRole('button',{name:'Sign in',exact:true}).click(); await page.waitForTimeout(8000); await browser.close();

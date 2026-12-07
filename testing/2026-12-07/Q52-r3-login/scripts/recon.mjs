import * as L from './lib.mjs';
const {browser,page}=await L.open();
await page.goto(L.BASE,{waitUntil:'networkidle'});
console.log('title',await page.title()); console.log((await L.text(page,800)).replace(/\n+/g,' | '));
await L.shot(page,'recon','01-signin');
await page.getByRole('button',{name:'Create an account',exact:true}).click(); await page.waitForTimeout(800);
console.log((await L.text(page,1200)).replace(/\n+/g,' | ')); await L.shot(page,'recon','02-signup');
await browser.close();

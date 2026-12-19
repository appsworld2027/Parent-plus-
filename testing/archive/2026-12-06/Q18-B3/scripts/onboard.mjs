import {open,BASE,shot,texts,signin} from './lib.mjs';
const [,,email,name,acad]=process.argv;
const {browser,ctx,page,log}=await open();
await signin(page,email);
console.log('SIGNEDIN',await texts(page));
if(await page.getByLabel('Your name').count()){
await page.getByLabel('Your name').fill(name);
await page.getByLabel('Academy name').fill(acad);
await page.getByRole('button',{name:'Create my workspace'}).click();
await page.waitForTimeout(9000);}
console.log(await texts(page));
await shot(page,'Q25-onboard','01-today');
console.log(JSON.stringify(log));
await browser.close();

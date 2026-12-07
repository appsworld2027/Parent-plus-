import {open,BASE,shot,texts,signin} from './lib.mjs';
const email=process.argv[2];
const {browser,ctx,page,log}=await open();
await signin(page,email);
await page.getByLabel('Class name').fill('Q25 Clay Saturday');
await page.getByLabel('Start time today').fill('07:00');
await page.getByLabel('Children names').fill('Ria Test\nAarav Test\nKiara Test');
await shot(page,'pilot-polish-Q25-quickstart','01-filled');
await page.getByRole('button',{name:'Create my class'}).click(); await page.waitForTimeout(6000);
console.log('AFTER QUICK:',(await texts(page)).slice(0,1500));
await shot(page,'pilot-polish-Q25-quickstart','02-after');
// double submit check: button again
console.log('create btn count',await page.getByRole('button',{name:'Create my class'}).count());
// settings inner
await page.getByText('☰',{exact:true}).first().click(); await page.waitForTimeout(1000);
await page.getByText('Settings and account',{exact:true}).click(); await page.waitForTimeout(2000);
await page.getByText('Settings',{exact:true}).last().click(); await page.waitForTimeout(3000);
console.log('SETTINGS INNER:',await texts(page));
await shot(page,'account-export-closure-Q25','01-settings-inner');
console.log(JSON.stringify(log)); await browser.close();

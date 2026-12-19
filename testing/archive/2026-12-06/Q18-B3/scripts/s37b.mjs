import {open,BASE,shot,texts,signin,menu,settle} from './lib.mjs';
const {browser,ctx,page,log}=await open();
await signin(page,process.argv[2]);
const ID='attendance-patterns-V4-S-37';
await page.getByRole('tab',{name:/Schedule/}).click(); await settle(page); await page.waitForTimeout(1500);
await page.getByRole('button',{name:'Add a class'}).click(); await page.waitForTimeout(2000);
await page.locator('select').first().selectOption({label:'Q25 Clay Saturday'});
await page.getByLabel('Start date (YYYY-MM-DD)').fill('2026-12-06');
await page.getByLabel('Start time (HH:MM, 24 hour)').fill('09:00'); await page.getByLabel('End time (HH:MM, 24 hour)').fill('09:30');
await page.getByRole('button',{name:'Save class'}).click(); await page.waitForTimeout(5000);
console.log('SAVED',(await texts(page)).slice(0,1200)); await shot(page,ID,'02-second-class-saved');
// open the 5 Dec class attendance
const att=page.getByRole('button',{name:/Attendance for Q25 Clay Saturday at 09:00/});
console.log('att btn',await att.count());
await att.click(); await settle(page); await page.waitForTimeout(2500);
await page.getByRole('button',{name:'Mark all present'}).click(); await page.waitForTimeout(500);
await page.getByText('absent',{exact:true}).first().click(); // Aarav
await shot(page,ID,'03-past-class-marked');
await page.getByRole('button',{name:'Save attendance to class'}).click(); await page.waitForTimeout(5000);
console.log('ATT SAVED',(await texts(page)).match(/Showing saved[^|]*/)?.[0]);
await page.getByRole('tab',{name:/Today/}).click(); await settle(page); await page.waitForTimeout(3000);
const t=await texts(page); const i=t.indexOf('check-in'); console.log('TODAY',i<0?'NO CHECK-IN CARD: '+t.slice(0,2500):t.slice(Math.max(0,i-200),i+700));
await shot(page,ID,'04-today-checkin');
console.log(JSON.stringify(log)); await browser.close();

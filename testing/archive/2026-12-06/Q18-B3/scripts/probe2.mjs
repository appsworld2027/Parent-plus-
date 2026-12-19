import {open,BASE,shot,texts,signin,menu,settle} from './lib.mjs';
const {browser,ctx,page,log}=await open();
await signin(page,process.argv[2]);
await page.getByRole('tab',{name:/Students/}).click(); await settle(page); await page.waitForTimeout(1500);
await page.getByText('Ria Test',{exact:true}).first().click(); await page.waitForTimeout(3500);
console.log('STUDENT',(await texts(page)).slice(0,2500)); await shot(page,'child-card-Q25','01-student-ria');
await page.getByRole('tab',{name:/Post/}).click(); await settle(page); await page.waitForTimeout(1500);
console.log('POST',(await texts(page)).slice(0,2500)); await shot(page,'skills-Q25','01-post');
console.log(JSON.stringify(log)); await browser.close();

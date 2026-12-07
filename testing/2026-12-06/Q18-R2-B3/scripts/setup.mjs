import {open,shot,texts,signup,STATE,newPassword} from './lib.mjs';
const run=process.argv[2]; const email=`qa-q37-${run}-owner@example.test`; const pw=newPassword();
const {browser,ctx,page,log}=await open();
await signup(page,email,pw,'Coach');
console.log('AFTER SIGNUP',await texts(page,800));
if(await page.getByLabel('Your name').count()){
  await page.getByLabel('Your name').fill('Coach Q42 Test');
  await page.getByLabel('Academy name').fill('Q42 Fictional Art Studio');
  await page.getByRole('button',{name:'Create my workspace'}).click(); await page.waitForTimeout(9000);
}
console.log('AFTER ONBOARD',await texts(page,1500));
await page.getByLabel('Class name').fill('Q42 Art Sunday');
await page.getByLabel('Start time today').fill('07:00');
await page.getByLabel('Children names').fill('Ria Test\nAarav Test\nKiara Test');
await page.getByRole('button',{name:'Create my class'}).click(); await page.waitForTimeout(7000);
console.log('AFTER QUICK',await texts(page,2000));
await shot(page,'Q42-setup','01-today');
await ctx.storageState({path:`${STATE}/owner.json`});
console.log(JSON.stringify(log)); await browser.close();

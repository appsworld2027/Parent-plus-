import {open,shot,dump,RUN,BASE,signIn,text} from './lib.mjs';
const names=process.argv.slice(2);
const {browser,page}=await open();
await signIn(page);
for (const n of names) {
  await page.getByRole('tab',{name:'Students',exact:true}).click();
  await page.waitForTimeout(1500);
  await page.getByRole('button',{name:'Add a student',exact:true}).click();
  await page.getByLabel('Student name',{exact:true}).fill(n);
  await page.getByLabel('Guardian name',{exact:true}).fill('Guardian of '+n);
  await page.getByLabel('Guardian email',{exact:true}).fill(`qa-q27-${RUN}-g-${n.replace(/\W/g,'').toLowerCase()}@example.test`);
  await page.getByRole('checkbox',{name:/Clay Juniors/}).first().click();
  await page.getByRole('button',{name:'Save student',exact:true}).click();
  await page.getByRole('button',{name:'View profile for '+n,exact:true}).waitFor({timeout:25000});
  console.log('saved',n);
}
await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(2000);
await shot(page,'q27-setup','roster');
console.log(await text(page,2500));
dump('students'); await browser.close();

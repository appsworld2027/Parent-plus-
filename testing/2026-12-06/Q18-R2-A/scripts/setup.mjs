import {open,shot,dump,RUN,BASE,STATE,genPw,emailFor,signUp,waitToday,text,log} from './lib.mjs'; import {saveState} from './lib.mjs';
const pw=genPw(); const email=emailFor('coach');
const {browser,ctx,page}=await open();
const t0=Date.now();
await signUp(page,email,pw);
log('after signup', (await text(page,500)).replace(/\n/g,' | '));
await shot(page,'q38-setup','01-after-signup');
await page.getByLabel('Your name',{exact:true}).fill('Fictional Coach Q38');
await page.getByLabel('Academy name',{exact:true}).fill('Fictional Music Room Q38 '+RUN);
await page.getByRole('button',{name:'Create my workspace',exact:true}).click();
await waitToday(page); log('today in',Date.now()-t0); await saveState(ctx,page);
await shot(page,'q38-setup','02-today-empty');
log((await text(page,1500)).replace(/\n/g,' | '));
await page.getByRole('tab',{name:'Students',exact:true}).click();
await page.getByRole('button',{name:'Batches',exact:true}).click();
await page.getByRole('button',{name:'Create a batch',exact:true}).click();
await page.getByLabel('Batch name',{exact:true}).fill('Keys Juniors');
await page.getByLabel('Room or location',{exact:true}).fill('Room 1');
await page.getByLabel('Monthly fee (₹)',{exact:true}).fill('1800');
await page.getByRole('button',{name:'Save batch',exact:true}).click();
await page.waitForTimeout(3000);
for (const n of ['Ria Test','Aarav Test','Kiara Test']) {
  await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(1200);
  const sb=page.getByRole('button',{name:'Students',exact:true}); if(await sb.count()) await sb.click();
  await page.getByRole('button',{name:'Add a student',exact:true}).click();
  await page.getByLabel('Student name',{exact:true}).fill(n);
  await page.getByLabel('Guardian name',{exact:true}).fill('Guardian of '+n);
  await page.getByLabel('Guardian email',{exact:true}).fill(`qa-q38-${RUN}-g-${n.split(' ')[0].toLowerCase()}@example.test`);
  const cb=page.getByRole('checkbox',{name:/Keys Juniors/}); if(await cb.count()) { const c=await cb.first().getAttribute('aria-checked'); if(c!=='true') await cb.first().click(); }
  await page.getByRole('button',{name:'Save student',exact:true}).click();
  await page.getByRole('button',{name:'View profile for '+n,exact:true}).waitFor({timeout:25000});
  log('saved',n);
}
await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(2000);
await shot(page,'q38-setup','03-roster');
log((await text(page,1500)).replace(/\n/g,' | '));
await saveState(ctx,page);
dump('setup',{email}); await browser.close();

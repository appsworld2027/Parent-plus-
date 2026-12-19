import {PW,open,BASE,D,txt,shot,waitToday} from './lib.mjs';
const {browser,ctx,page}=await open(); const log=(...a)=>console.log(...a);
await page.goto(BASE+'/',{waitUntil:'networkidle'}); await page.getByLabel('Email address',{exact:true}).fill('qa-r3-q62-review-coach@example.test'); await page.getByLabel('Password',{exact:true}).fill(PW); await page.getByRole('button',{name:'Sign in',exact:true}).click(); await waitToday(page);
async function day(p,d){ await p.getByRole('tab',{name:'Schedule',exact:true}).click(); await p.waitForTimeout(2500); await p.getByRole('button',{name:d,exact:true}).click(); await p.waitForTimeout(2500); }
const bodies=[]; await page.route('**/rest/v1/rpc/post_batch_announcement*',r=>{ bodies.push(r.request().postData()||''); r.fulfill({status:200,contentType:'application/json',body:'{}'}); });
await page.clock.install({time:new Date('2026-12-07T18:29:30Z')}); await page.reload({waitUntil:'networkidle'}); await waitToday(page);
await day(page,'Tue, 8 Dec');
await page.getByRole('button',{name:/^Remind families about Weekday U14/}).first().click(); await page.waitForTimeout(2500);
log('before midnight body:',bodies.at(-1)?.slice(0,300)); await shot(page,'class-reminders-X-017','a-before-midnight');
await browser.close();

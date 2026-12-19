import {PW,open,BASE,D,txt,shot,waitToday} from './lib.mjs';
const {browser,ctx,page}=await open(); const log=(...a)=>console.log(...a);
await page.goto(BASE+'/',{waitUntil:'networkidle'}); await page.getByLabel('Email address',{exact:true}).fill('qa-r3-q62-review-coach@example.test'); await page.getByLabel('Password',{exact:true}).fill(PW); await page.getByRole('button',{name:'Sign in',exact:true}).click(); await waitToday(page);
async function day(p,d){ await p.getByRole('tab',{name:'Schedule',exact:true}).click(); await p.waitForTimeout(2500); await p.getByRole('button',{name:d,exact:true}).click(); await p.waitForTimeout(2500); }
const bodies=[]; await page.route('**/rest/v1/rpc/post_batch_announcement*',r=>{ bodies.push(r.request().postData()||''); r.fulfill({status:200,contentType:'application/json',body:'{}'}); });


import {mkClass} from './h3.mjs';
log('mk:',await mkClass(page,'2026-12-07','23:00','23:30'));
await page.clock.install({time:new Date('2026-12-07T17:29:00Z')}); await page.reload({waitUntil:'networkidle'}); await waitToday(page); await day(page,'Mon, 7 Dec');
log('22:59 remind btns=',await page.getByRole('button',{name:/^Remind families about/}).count()); await shot(page,'class-reminders-X-030','a-1min-before');
await page.clock.fastForward(120000); await page.getByRole('button',{name:'Tue, 8 Dec',exact:true}).click(); await page.waitForTimeout(1500); await page.getByRole('button',{name:'Mon, 7 Dec',exact:true}).click(); await page.waitForTimeout(2500);
log('23:01 remind btns=',await page.getByRole('button',{name:/^Remind families about/}).count()); await shot(page,'class-reminders-X-030','b-1min-after');
await browser.close();

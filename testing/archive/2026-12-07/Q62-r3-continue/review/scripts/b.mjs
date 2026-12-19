import {PW,open,BASE,D,txt,shot,waitToday} from './lib.mjs';
const {browser,ctx,page}=await open();
const log=(...a)=>console.log(...a);
async function signIn(p){ await p.goto(BASE+'/',{waitUntil:'networkidle'}); await p.getByLabel('Email address',{exact:true}).fill('qa-r3-q62-review-coach@example.test'); await p.getByLabel('Password',{exact:true}).fill(PW); await p.getByRole('button',{name:'Sign in',exact:true}).click(); await waitToday(p); }
async function day(p,d){ const dm=p.getByRole('button',{name:'Dismiss',exact:true}); if(await dm.count()) await dm.first().click({timeout:2000}).catch(()=>{}); const bk=p.getByRole('button',{name:'Back to classes'}); if(await bk.count()) await bk.click().catch(()=>{}); await p.getByRole('tab',{name:'Schedule',exact:true}).click(); await p.waitForTimeout(2500); await p.getByRole('button',{name:d,exact:true}).click(); await p.waitForTimeout(2500); }
const msgs=async(p,re)=> (await p.locator('body').innerText()).split('\n').filter(l=>re.test(l)).slice(0,10).join(' | ');
await signIn(page);
// ---- 6201 keyboard / dialog on 9 Dec
await day(page,'Wed, 9 Dec');
await page.getByRole('button',{name:/^Cancel class Weekday U14/}).first().focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(800);
const ai=async()=>page.evaluate(()=>{const e=document.activeElement; return e?(e.tagName+':'+(e.getAttribute('aria-label')||e.innerText||'').trim().slice(0,40)):null});
log('6201 focus after open:',await ai(), 'dialogRole:',await page.locator('[role=dialog],[aria-modal=true]').count());
await shot(page,'cancel-reason-X-022','01-panel-open');
await page.keyboard.press('Escape'); await page.waitForTimeout(500); log('6201 panel still open after Escape:',await page.getByText('Cancel this class?').count());
const seq=[]; for(let i=0;i<4;i++){ await page.keyboard.press('Tab'); seq.push(await ai()); } log('6201 tab seq:',seq.join(' > '));
// cancel it (for X-029)
if(!(await page.getByText('Cancel this class?').count())){ await page.getByRole('button',{name:/^Cancel class Weekday U14/}).first().click(); await page.waitForTimeout(600);} 
await page.getByLabel(/Reason for cancelling/).fill('Hall closed (fictional Q62rev)'); await page.getByRole('button',{name:'Confirm cancel class'}).click(); await page.waitForTimeout(3500);
log('X-029 after cancel:',await msgs(page,/Scheduled|Cancelled|Remind|Send notice/),' remind btns=',await page.getByRole('button',{name:/^Remind families about/}).count()); await shot(page,'class-reminders-X-029','01-cancelled-no-remind');
// ---- 6204 lost response on 10 Dec
await day(page,'Thu, 10 Dec');
await page.route('**/rest/v1/rpc/cancel_class*',async r=>{ await r.fetch(); await r.abort('connectionreset'); });
await page.getByRole('button',{name:/^Cancel class Weekday U14/}).first().click(); await page.waitForTimeout(600); await page.getByLabel(/Reason for cancelling/).fill('Lost answer (fictional Q62rev)'); await page.getByRole('button',{name:'Confirm cancel class'}).click(); await page.waitForTimeout(5000);
log('6204 lost answer screen:',await msgs(page,/Scheduled|Cancelled|not cancelled|Reference|retry/)); await shot(page,'schedule-changes-X-011','01-cancel-answer-lost'); await page.unroute('**/rest/v1/rpc/cancel_class*');
// ---- 6205 holiday + cancel_class 500 on 11 Dec
await day(page,'Fri, 11 Dec'); await page.getByRole('button',{name:'Holidays',exact:true}).click(); await page.waitForTimeout(1200);
await page.route('**/rest/v1/rpc/cancel_class*',r=>r.fulfill({status:500,contentType:'application/json',body:'{"message":"boom","code":"XX000"}'}));
await page.getByRole('button',{name:'Mark this day as a holiday'}).click(); await page.waitForTimeout(1500);
const cc=page.getByRole('button',{name:'Cancel classes',exact:true}); if(await cc.count()) await cc.click(); await page.waitForTimeout(4500);
log('6205 screen:',await msgs(page,/could not|Could not|retry|Reference|Scheduled|Cancelled|Action needs/)); await shot(page,'schedule-changes-SC-008','01-holiday-cancel-fails'); await page.unroute('**/rest/v1/rpc/cancel_class*');
// ---- 6203 holiday add 500
await page.route('**/rest/v1/academy_holidays*',r=>r.request().method()==='GET'?r.continue():r.fulfill({status:500,contentType:'application/json',body:'{"message":"boom","code":"XX000"}'}));
await page.route('**/rest/v1/rpc/**holiday**',r=>r.fulfill({status:500,contentType:'application/json',body:'{"message":"boom","code":"XX000"}'}));
await page.getByLabel('Holiday date').fill('2027-03-03'); await page.getByLabel('Holiday name').fill('Fail test (fictional Q62rev)'); await page.getByRole('button',{name:'Add holiday'}).click(); await page.waitForTimeout(3500);
log('6203 screen:',await msgs(page,/could not|Could not|Reference|reference|failed/i)); await shot(page,'holiday-calendar-X-020','01-add-fails-500');
await page.unroute('**/rest/v1/academy_holidays*'); await page.unroute('**/rest/v1/rpc/**holiday**');
// ---- X-024 add then remove, X-010 many
await page.getByLabel('Holiday date').fill('2027-01-26'); await page.getByLabel('Holiday name').fill('Republic (fictional Q62rev)'); await page.getByRole('button',{name:'Add holiday'}).click(); await page.waitForTimeout(3500);
log('X-024 added:',await msgs(page,/Holiday added|2027-01-26|Remove/)); await shot(page,'holiday-calendar-X-024','01-added');
await page.getByRole('button',{name:/^Remove Republic/}).click(); await page.waitForTimeout(3500); log('X-024 removed:',await msgs(page,/Holiday removed|2027-01-26|No holidays|Remove/)); await shot(page,'holiday-calendar-X-024','02-removed');
await page.reload({waitUntil:'networkidle'}); await waitToday(page); await day(page,'Fri, 11 Dec'); await page.getByRole('button',{name:'Holidays',exact:true}).click().catch(()=>{}); await page.waitForTimeout(2500); log('X-024 after reload:',await msgs(page,/2027-01-26|No holidays|^20\d\d-/)); await shot(page,'holiday-calendar-X-024','03-after-reload');
// ---- 6206 reminder lost answer on 12 Dec
await day(page,'Sat, 12 Dec');
await page.route('**/rest/v1/rpc/post_batch_announcement*',async r=>{ await r.fetch(); await r.abort('connectionreset'); });
await page.getByRole('button',{name:/^Remind families about Weekday U14/}).first().click(); await page.waitForTimeout(5000);
log('6206 lost answer:',await msgs(page,/could not|Could not|saved|Reminder sent|already|Reference|Send notice/)); await shot(page,'class-reminders-X-011','01-remind-answer-lost'); await page.unroute('**/rest/v1/rpc/post_batch_announcement*');
const rb=page.getByRole('button',{name:/^Remind families about Weekday U14/}); if(await rb.count()){ await rb.first().click(); await page.waitForTimeout(4000); } log('6206 retry:',await msgs(page,/could not|Could not|saved|Reminder sent|already|Reference|Send notice|Families notified/)); await shot(page,'class-reminders-X-011','02-remind-retry');
// ---- schedule-changes-X-029 validation: end before start
await page.getByRole('button',{name:'Add a class'}).click(); await page.waitForTimeout(800);
await page.getByLabel('Class batch').selectOption({label:'Weekday U14'}); await page.getByLabel('Start date (YYYY-MM-DD)').fill('2026-12-19'); await page.getByLabel('Start time (HH:MM, 24 hour)').fill('18:00'); await page.getByLabel('End time (HH:MM, 24 hour)').fill('17:00');
await page.getByRole('button',{name:'Save class'}).click(); await page.waitForTimeout(2500); log('X-029 end<start:',await msgs(page,/must be after|Enter|Choose|could not/i)); await shot(page,'schedule-changes-X-029','01-end-before-start');
await ctx.storageState({path:D+'coach-state.json'});
// ---- 6207 race on 13 Dec with two devices
const c2=await browser.newContext({viewport:{width:390,height:844},timezoneId:'Asia/Kolkata',locale:'en-IN'}); const p2=await c2.newPage(); await signIn(p2);
await page.reload({waitUntil:'networkidle'}); await waitToday(page);
await day(page,'Sun, 13 Dec'); await day(p2,'Sun, 13 Dec');
const b1=page.getByRole('button',{name:/^Remind families about Weekday U14/}).first(), b2=p2.getByRole('button',{name:/^Remind families about Weekday U14/}).first();
await Promise.all([b1.click(),b2.click()]); await page.waitForTimeout(5000);
log('6207 A:',await msgs(page,/Reminder sent|already|could not|Families notified/)); log('6207 B:',await msgs(p2,/Reminder sent|already|could not|Families notified/)); await shot(page,'class-reminders-X-009','01-device-A'); await shot(p2,'class-reminders-X-009','02-device-B');
await browser.close();

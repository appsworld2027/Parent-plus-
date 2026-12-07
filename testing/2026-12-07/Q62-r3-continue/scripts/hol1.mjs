export default async function({S,L,log}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const logs=[]; page.on('console',m=>logs.push(m.type()+': '+m.text().slice(0,200)));
 const panel=async()=>{ await H.day(page,'Sun, 13 Dec'); if(!(await page.getByLabel('Holiday date').count())) await page.getByRole('button',{name:'Holidays',exact:true}).click(); await page.waitForTimeout(2500); };
 const hl=async()=> (await L.text(page,9000)).split('\n').filter(l=>/Your holidays|No holidays|Loading|fictional Q62|Holiday (added|removed)|could not|Try again|Holidays could|^20\d\d-/i.test(l)).join(' | ');
 // loading
 await H.day(page,'Sun, 13 Dec'); if(await page.getByLabel('Holiday date').count()) await page.getByRole('button',{name:'Holidays',exact:true}).click(); await page.waitForTimeout(800); await page.route('**/rest/v1/academy_holidays*',async r=>{ await new Promise(x=>setTimeout(x,8000)); await r.continue(); });
 await page.getByRole('button',{name:'Holidays',exact:true}).click(); await page.waitForTimeout(1500); log('LOADING: '+await hl()); await H.shots(page,['holiday-calendar-X-010'],'01-loading'); await page.waitForTimeout(8000); await page.unroute('**/rest/v1/academy_holidays*');
 await page.waitForTimeout(1500); log('ONE: '+await hl()); await H.shots(page,['holiday-calendar-X-010'],'02-one-holiday');
 // add 3 more -> many; then add/remove 26 Jan 2027
 const add=async(d,n)=>{ await page.getByLabel('Holiday date').fill(d); await page.getByLabel('Holiday name').fill(n); await page.getByRole('button',{name:'Add holiday'}).click(); await page.waitForTimeout(3500); };
 await add('2027-01-26','Republic Day (fictional Q62)'); log('ADDED 26 Jan: '+await hl()); await H.shots(page,['holiday-calendar-X-024'],'01-added-26-jan');
 await page.reload({waitUntil:'networkidle'}); await L.waitToday(page); await panel(); log('AFTER RELOAD: '+await hl());
 await page.getByRole('button',{name:/^Remove Republic Day/}).click(); await page.waitForTimeout(3500); log('REMOVED: '+await hl()); await H.shots(page,['holiday-calendar-X-024'],'02-removed-26-jan');
 await page.reload({waitUntil:'networkidle'}); await L.waitToday(page); await panel(); log('AFTER RELOAD 2: '+await hl()); await H.shots(page,['holiday-calendar-X-024'],'03-after-reload');
 // jump to 26 Jan 2027: no leftover holiday marking
 await H.jump(page,'2027-01-26'); log('26 Jan schedule: '+(await L.text(page,4000)).split('\n').filter(l=>/holiday|No classes|Cancelled/i.test(l)).join(' | '));
 // many
 await panel(); await add('2027-02-01','H1 (fictional Q62)'); await add('2027-02-02','H2 (fictional Q62)'); log('MANY: '+await hl()); await H.shots(page,['holiday-calendar-X-010'],'03-many-holidays');
 // empty: remove all three then show empty
 for(const n of ['H1','H2']){ await page.getByRole('button',{name:new RegExp('^Remove '+n)}).click(); await page.waitForTimeout(3000);} 
 await page.getByRole('button',{name:/^Remove Christmas/}).click(); await page.waitForTimeout(3500); log('EMPTY: '+await hl()); await H.shots(page,['holiday-calendar-X-010'],'04-empty');
 // re-add Christmas
 await add('2026-12-25','Christmas (fictional Q62)');
 // failure: 500 on add -> observability
 logs.length=0; await page.route('**/rest/v1/rpc/**holiday**',r=>r.fulfill({status:500,contentType:'application/json',body:JSON.stringify({message:'boom',code:'XX000'})})); await page.route('**/rest/v1/academy_holidays*',r=>r.request().method()==='GET'?r.continue():r.fulfill({status:500,contentType:'application/json',body:JSON.stringify({message:'boom',code:'XX000'})}));
 await add('2027-03-03','Fail test (fictional Q62)'); log('FAIL add: '+(await L.text(page,9000)).split('\n').filter(l=>/could not|try again|reference|error|failed/i.test(l)).join(' | ')); await H.shots(page,['holiday-calendar-X-020'],'01-add-fails-500');
 log('CONSOLE: '+logs.slice(0,8).join(' || ')); await page.unroute('**/rest/v1/rpc/**holiday**'); await page.unroute('**/rest/v1/academy_holidays*');
}

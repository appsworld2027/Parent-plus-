export default async function({S,L,log}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const logs=[]; page.on('console',m=>logs.push(m.type()+': '+m.text().slice(0,160)));
 const msgs=async(re)=> (await L.text(page,12000)).split('\n').filter(l=>re.test(l)).slice(0,8).join(' | ');
 const ev=[]; L.trace(page,ev,/cancel_class|class_sessions|send_batch|post_batch/);
 // (a) holiday save fails part-way: 500 on cancel_class
 await H.day(page,'Wed, 9 Dec'); log('Wed 9 Dec: '+await msgs(/Scheduled|Cancelled|child/));
 if(!(await page.getByLabel('Holiday date').count())) await page.getByRole('button',{name:'Holidays',exact:true}).click(); await page.waitForTimeout(800);
 await page.route('**/rest/v1/rpc/cancel_class*',r=>r.fulfill({status:500,contentType:'application/json',body:'{"message":"boom","code":"XX000"}'}));
 await page.getByRole('button',{name:'Mark this day as a holiday'}).click(); await page.waitForTimeout(4000); log('HOLIDAY fail: '+await msgs(/could not|Could not|try|Try|reference|ref|error|cancel/i)); await H.shots(page,['schedule-changes-SC-008','schedule-changes-X-026'],'01-holiday-fails-500'); await page.unroute('**/rest/v1/rpc/cancel_class*');
 log('after fail class list: '+await msgs(/Scheduled|Cancelled/)); log('CONSOLE: '+logs.slice(0,6).join(' || ')); logs.length=0;
 // (b) lost response on cancel
 await H.day(page,'Wed, 9 Dec');
 await page.route('**/rest/v1/rpc/cancel_class*',async r=>{ await r.fetch(); await r.abort('connectionreset'); });
 await page.getByRole('button',{name:/^Cancel class Sunrise Under-10/}).first().click(); await page.waitForTimeout(600); await page.getByLabel(/Reason for cancelling/).fill('Lost response test (fictional Q62)'); await page.getByRole('button',{name:'Confirm cancel class'}).click(); await page.waitForTimeout(5000);
 log('LOST RESPONSE cancel, screen: '+await msgs(/Scheduled|Cancelled|Could not|could not|try|Try|Cancel this class|Restore/)); await H.shots(page,['schedule-changes-X-011'],'01-cancel-response-lost');
 await page.unroute('**/rest/v1/rpc/cancel_class*');
 // reload shows truth
 await page.reload({waitUntil:'networkidle'}); await L.waitToday(page); await H.day(page,'Wed, 9 Dec'); log('after reload truth: '+await msgs(/Scheduled|Cancelled|Restore|Cancel class/)); await H.shots(page,['schedule-changes-X-011'],'02-after-reload-truth');
 // retry cancel
 const c=page.getByRole('button',{name:/^Cancel class Sunrise Under-10/}); if(await c.count()){ await c.first().click(); await page.waitForTimeout(600); await page.getByLabel(/Reason for cancelling/).fill('Lost response test (fictional Q62)'); await page.getByRole('button',{name:'Confirm cancel class'}).click(); await page.waitForTimeout(4000); log('retry: '+await msgs(/Scheduled|Cancelled|Could not|already/)); } else log('no cancel button on retry (already cancelled)');
 await H.shots(page,['schedule-changes-X-011'],'03-after-retry');
 log(ev.slice(-12).join('\n'));
}

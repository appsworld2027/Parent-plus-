export default async function({S,L,log}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const logs=[]; page.on('console',m=>logs.push(m.type()+': '+m.text().slice(0,160)));
 const msgs=async(re)=> (await L.text(page,12000)).split('\n').filter(l=>re.test(l)).slice(0,10).join(' | ');
 await page.reload({waitUntil:'networkidle'}); await L.waitToday(page);
 // (a) holiday partial failure Tue 8 Dec
 await H.day(page,'Tue, 8 Dec'); log('Tue 8: '+await msgs(/Scheduled|Cancelled|child/));
 await page.getByRole('button',{name:'Holidays',exact:true}).click(); await page.waitForTimeout(800);
 await page.route('**/rest/v1/rpc/cancel_class*',r=>r.fulfill({status:500,contentType:'application/json',body:'{"message":"boom","code":"XX000"}'}));
 await page.getByRole('button',{name:'Mark this day as a holiday'}).click(); await page.waitForTimeout(1500); await page.getByRole('button',{name:'Cancel classes',exact:true}).click(); await page.waitForTimeout(4500);
 log('HOLIDAY partial fail: '+await msgs(/could not|Could not|retry|Retry|Reference|reference|cancelled|Cancelled|Scheduled/)); await H.shots(page,['schedule-changes-SC-008','schedule-changes-X-026'],'02-holiday-confirm-fails-500'); log('CONSOLE: '+logs.slice(0,6).join(' || ')); await page.unroute('**/rest/v1/rpc/cancel_class*');
 log('list after: '+await msgs(/Scheduled|Cancelled/));
 // (b) lost response, retry without reload, Mon 14 Dec
 await page.reload({waitUntil:'networkidle'}); await L.waitToday(page); await H.day(page,'Mon, 14 Dec'); log('Mon 14: '+await msgs(/Scheduled|Cancelled|child/));
 await page.route('**/rest/v1/rpc/cancel_class*',async r=>{ await r.fetch(); await r.abort('connectionreset'); });
 await page.getByRole('button',{name:/^Cancel class /}).first().click(); await page.waitForTimeout(600); await page.getByLabel(/Reason for cancelling/).fill('Lost response retry (fictional Q62)'); await page.getByRole('button',{name:'Confirm cancel class'}).click(); await page.waitForTimeout(4500);
 log('after lost response: '+await msgs(/Scheduled|Cancelled|Could not|could not|Reference|not cancelled/)); await page.unroute('**/rest/v1/rpc/cancel_class*');
 await page.getByRole('button',{name:'Confirm cancel class'}).click().catch(()=>log('confirm button not present')); await page.waitForTimeout(4500);
 log('after RETRY (no reload): '+await msgs(/Scheduled|Cancelled|Could not|could not|Reference|already|not cancelled/)); await H.shots(page,['schedule-changes-X-011'],'04-retry-after-lost-response');
 await page.reload({waitUntil:'networkidle'}); await L.waitToday(page); await H.day(page,'Mon, 14 Dec'); log('after reload: '+await msgs(/Scheduled|Cancelled|Restore/));
}

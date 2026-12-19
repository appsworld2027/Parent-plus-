export default async function({S,L,log}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const logs=[]; page.on('console',m=>logs.push(m.type()+': '+m.text().slice(0,160)));
 const ev=[]; L.trace(page,ev,/post_batch|send_batch|batch_announce/); const msgs=async(re)=> (await L.text(page,12000)).split('\n').filter(l=>re.test(l)).slice(0,10).join(' | ');
 await page.reload({waitUntil:'networkidle'}); await L.waitToday(page); await H.day(page,'Tue, 8 Dec');
 // failure 500
 await page.route('**/rest/v1/rpc/*announcement*',r=>r.fulfill({status:500,contentType:'application/json',body:'{"message":"boom","code":"XX000"}'}));
 await page.getByRole('button',{name:/^Remind families about/}).first().click(); await page.waitForTimeout(3500);
 log('REMIND 500: '+await msgs(/remind|Reminder|Could not|could not|Reference|try|Try|sent/i)+' || alerts: '+(await page.locator('[role=alert]').allInnerTexts()).join(' / ')); await H.shots(page,['class-reminders-X-026'],'01-remind-fails-500'); log('CONSOLE: '+logs.slice(0,5).join(' || ')); await page.unroute('**/rest/v1/rpc/*announcement*');
 // lost response
 await page.route('**/rest/v1/rpc/*announcement*',async r=>{ await r.fetch(); await r.abort('connectionreset'); });
 await page.getByRole('button',{name:/^Remind families about/}).first().click(); await page.waitForTimeout(4500);
 log('REMIND lost response: '+await msgs(/Reminder|Could not|could not|Reference|try|Try|sent/i)+' || alerts: '+(await page.locator('[role=alert]').allInnerTexts()).join(' / ')); await H.shots(page,['class-reminders-X-011'],'01-remind-response-lost'); await page.unroute('**/rest/v1/rpc/*announcement*');
 await page.getByRole('button',{name:/^Remind families about/}).first().click().catch(()=>log('no remind button')); await page.waitForTimeout(4500);
 log('REMIND retry: '+await msgs(/Reminder|Could not|could not|Reference|already|sent/i)+' || alerts: '+(await page.locator('[role=alert]').allInnerTexts()).join(' / ')); await H.shots(page,['class-reminders-X-011'],'02-remind-retry');
 log(ev.join('\n'));
}

export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const ev=[]; L.trace(page,ev,/save_venue|class_reschedules/);
 await H.openBatch(page,'Sunrise Under-10'); const V=page.getByLabel('Venue',{exact:true}), R=page.getByLabel('Rent or booking note',{exact:true});
 await page.route('**/rest/v1/rpc/save_venue_note',r=>r.fulfill({status:500,contentType:'application/json',body:'{"message":"boom"}'}));
 await V.fill('Hall B (fictional Q63)'); await R.fill('Rent paid monthly (fictional)'); await page.getByRole('button',{name:'Save venue note'}).click(); await page.waitForTimeout(2500);
 log('FAIL SAVE: '+(await L.lines(page,/venue|Could not|try again/i,12000)).slice(0,4).join('|')+' ; kept venue='+await V.inputValue()+' rent='+await R.inputValue()); await V.scrollIntoViewIfNeeded(); await H.shots(page,['venue-reschedule-history-SC-008'],'01-failed-save-keeps-text');
 await page.unroute('**/rest/v1/rpc/save_venue_note'); ev.length=0;
 const b=page.getByRole('button',{name:'Save venue note'}); await b.dblclick(); await page.waitForTimeout(3000);
 log('DOUBLE TAP: '+(await L.lines(page,/Venue note saved|Could not/i,12000)).slice(0,2).join('|')+' ; save calls='+ev.filter(e=>/REQ POST.*save_venue/.test(e)).length); await H.shots(page,['venue-reschedule-history-SC-008'],'02-double-tap-saved-once');
 // load failure of history
 await page.route('**/rest/v1/class_reschedules**',r=>r.fulfill({status:500,contentType:'application/json',body:'{"message":"boom"}'}));
 await H.openBatch(page,'Sunrise Under-10'); await page.waitForTimeout(1500); const t=await L.text(page,30000); const i=t.indexOf('Rescheduled classes'); log('HIST LOADFAIL: '+(i>=0?t.slice(i,i+300).split('\n').join(' | '):'section missing')); 
 const tr=page.getByRole('button',{name:/Try again/}); log('try again buttons '+await tr.count()); await page.getByText('Rescheduled classes').first().scrollIntoViewIfNeeded().catch(()=>{}); await H.shots(page,['venue-reschedule-history-SC-008'],'03-history-load-failed');
 await page.unroute('**/rest/v1/class_reschedules**'); if(await tr.count()){ await tr.last().click(); await page.waitForTimeout(2500); const t2=await L.text(page,30000); const j=t2.indexOf('Rescheduled classes'); log('AFTER TRY AGAIN: '+t2.slice(j,j+200).split('\n').join(' | ')); }
}

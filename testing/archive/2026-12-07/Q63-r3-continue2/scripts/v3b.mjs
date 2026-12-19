export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page;
 await page.route('**/rest/v1/class_reschedules**',r=>r.fulfill({status:500,contentType:'application/json',body:'{"message":"boom"}'}));
 await H.openBatch(page,'Sunrise Under-10'); await page.waitForTimeout(1500); const t=await L.text(page,30000); const i=t.indexOf('Rescheduled classes'); log('HIST LOADFAIL: '+(i>=0?t.slice(i,i+300).split('\n').join(' | '):'section missing'));
 const tr=page.getByRole('button',{name:/Try again/}); log('try again buttons '+await tr.count()); await page.getByText('Rescheduled classes').first().scrollIntoViewIfNeeded().catch(()=>{}); await H.shots(page,['venue-reschedule-history-SC-008'],'03-history-load-failed');
 await page.unroute('**/rest/v1/class_reschedules**'); if(await tr.count()){ await tr.last().click(); await page.waitForTimeout(2500); const t2=await L.text(page,30000); const j=t2.indexOf('Rescheduled classes'); log('AFTER TRY AGAIN: '+t2.slice(j,j+200).split('\n').join(' | ')); }
}

export default async function({S,L,log}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page;
 await page.reload({waitUntil:'networkidle'}); await L.waitToday(page); await H.day(page,'Tue, 8 Dec'); await page.getByRole('button',{name:'Holidays',exact:true}).click(); await page.waitForTimeout(800);
 await page.route('**/rest/v1/rpc/cancel_class*',r=>r.fulfill({status:500,contentType:'application/json',body:'{"message":"boom","code":"XX000"}'}));
 await page.getByRole('button',{name:'Mark this day as a holiday'}).click(); await page.waitForTimeout(1200); await page.getByRole('button',{name:'Cancel classes',exact:true}).click();
 for(const ms of [300,1000,2500]){ await page.waitForTimeout(ms); const t=(await L.text(page,12000)).split('\n'); log(ms+'ms: '+t.filter(l=>/Reference|Could not|could not|not cancelled|saved|Schedule updated|retry/i.test(l)).join(' | ')+' || alerts: '+(await page.locator('[role=alert]').allInnerTexts()).join(' / ')); if(ms==1000){ await page.evaluate(()=>window.scrollTo(0,0)); await H.shots(page,['schedule-changes-SC-008'],'03-holiday-fail-1s'); } }
 await page.unroute('**/rest/v1/rpc/cancel_class*'); }

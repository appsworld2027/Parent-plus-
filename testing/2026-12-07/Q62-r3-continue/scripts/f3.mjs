export default async function({S,L,log}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page;
 await page.reload({waitUntil:'networkidle'}); await L.waitToday(page); await H.day(page,'Tue, 8 Dec');
 await page.getByRole('button',{name:'Holidays',exact:true}).click(); await page.waitForTimeout(800);
 await page.route('**/rest/v1/rpc/cancel_class*',r=>r.fulfill({status:500,contentType:'application/json',body:'{"message":"boom","code":"XX000"}'}));
 await page.getByRole('button',{name:'Mark this day as a holiday'}).click(); await page.waitForTimeout(1500);
 log('after mark click: '+(await L.text(page,12000)).split('\n').filter(l=>/holiday|Cancel classes|Keep/i.test(l)).join(' | '));
 const b=page.getByRole('button',{name:'Cancel classes',exact:true}); log('confirm count '+await b.count()); if(await b.count()){ await b.click(); await page.waitForTimeout(4500); }
 await page.evaluate(()=>window.scrollTo(0,0)); await page.locator('body').evaluate(()=>{}); 
 const t=(await L.text(page,12000)).split('\n'); log('TOP: '+t.slice(0,14).join(' | ')); log('KEY: '+t.filter(l=>/Reference|could not|Could not|not cancelled|failed/i.test(l)).join(' | '));
 await page.getByText(/Reference|Could not|not cancelled/).first().scrollIntoViewIfNeeded().catch(()=>{}); await H.shots(page,['schedule-changes-SC-008'],'03-holiday-fail-message'); await page.unroute('**/rest/v1/rpc/cancel_class*'); }

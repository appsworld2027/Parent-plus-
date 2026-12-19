export default async function({page,L,log}){
  // Reports menu
  await page.getByRole('button',{name:/^Menu/}).first().click().catch(()=>page.getByText('☰').first().click()); await page.waitForTimeout(1200);
  log('menu has Reports line: '+(await L.lines(page,/Attendance, enrolment, fees, updates/,6000)).length);
  await page.getByText('Reports',{exact:true}).first().click(); await page.waitForTimeout(3500);
  log('REPORTS: '+(await L.text(page,900)).replace(/\n/g,' | ')); await L.shot(page,'academy-reports-SC-006','R09-01-reports');
  // Today unwell card
  await page.getByRole('tab',{name:'Today',exact:true}).click({force:true}); await page.waitForTimeout(2500);
  const b=page.getByRole('button',{name:/I cannot teach today|cannot teach/}).first(); if(await b.count()) await b.click().catch(()=>{});
  await page.waitForTimeout(1000);
  log('UNWELL inputs: '+JSON.stringify(await page.locator('input:visible,textarea:visible').evaluateAll(es=>es.map(e=>(e.getAttribute('aria-label')||e.placeholder)+'|'+e.value))));
  const t=await L.text(page,6000); log('UNWELL: '+t.slice(t.indexOf('I cannot teach'),t.indexOf('I cannot teach')+300).replace(/\n/g,' | '));
  await page.locator('text=I cannot teach today').first().scrollIntoViewIfNeeded().catch(()=>{}); await L.shot(page,'coach-plus-week-fees-unwell-X-022','R10-01-unwell');
  // monthly report fault
  await page.route('**/rest/v1/**',r=>{ const u=r.request().url(); if(/rpc\/|fee|progress|attendance|student_notes|notes|class_session|check|report/i.test(u)) return r.fulfill({status:500,contentType:'application/json',body:'{"message":"boom"}'}); return r.continue(); });
  await page.getByRole('tab',{name:'Students',exact:true}).click({force:true}); await page.waitForTimeout(1500);
  const bk=page.getByRole('button',{name:'Back to students',exact:true}); if(await bk.count()) await bk.first().click().catch(()=>{});
  await page.getByRole('button',{name:'View profile for Omi Test',exact:true}).click().catch(e=>log('no profile')); await page.waitForTimeout(2500);
  await page.getByRole('button',{name:/Prepare December 2026 report/}).click().catch(e=>log('no prepare')); await page.waitForTimeout(5000);
  log('MPR fault: '+(await L.lines(page,/could not|Nothing was changed|try again|Check/i,4000)).join(' / '));
  await L.shot(page,'monthly-progress-report-X-011','R11-01-fault');
  await page.unroute('**/rest/v1/**');
}

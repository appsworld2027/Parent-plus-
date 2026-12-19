export default async function({page,L,log}){
  await page.getByRole('tab',{name:'Today',exact:true}).click(); await page.waitForTimeout(2500); await page.getByRole('button',{name:/^Menu/}).first().click(); await page.waitForTimeout(1500);
  await page.route('**/rest/v1/class_sessions*',r=>r.fulfill({status:500,contentType:'application/json',body:'{"message":"injected QA fault"}'}));
  await page.getByText('Reports',{exact:true}).first().click(); await page.waitForTimeout(25000);
  const t=await L.text(page,4000); const i=t.indexOf('Reports'); log('FAIL25s: '+t.slice(i,i+400).replace(/\n/g,' | ')); await L.shot(page,'academy-reports-SC-004','01-load-failure');
  await page.unroute('**/rest/v1/class_sessions*'); const b=page.getByRole('button',{name:'Try again'}); log('try again count '+await b.count()); if(await b.count()){ await b.first().click(); await page.waitForTimeout(6000); const t2=await L.text(page,4000); log('RETRY: '+t2.slice(t2.indexOf('Attendance report'),t2.indexOf('Attendance report')+200).replace(/\n/g,' | ')); await L.shot(page,'academy-reports-SC-004','02-after-try-again'); }
}

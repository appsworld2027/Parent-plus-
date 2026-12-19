export default async function({page,L,log}){
  await page.getByRole('tab',{name:'Students',exact:true}).click({force:true}); await page.waitForTimeout(2500);
  const bk=page.getByRole('button',{name:'Back to students',exact:true}); if(await bk.count()) await bk.first().click().catch(()=>{}); await page.waitForTimeout(1000);
  await page.getByRole('button',{name:'View profile for Omi Test',exact:true}).click({timeout:15000}); await page.waitForTimeout(3000);
  await page.route('**/rest/v1/**',r=>r.fulfill({status:500,contentType:'application/json',body:'{"message":"boom"}'}));
  await page.getByRole('button',{name:/Prepare December 2026 report/}).click(); await page.waitForTimeout(5000);
  log('MPR fault: '+(await L.lines(page,/could not|Nothing was changed|try again|Check/i,5000)).join(' / '));
  await L.shot(page,'monthly-progress-report-X-011','R11-01-fault');
  await page.unroute('**/rest/v1/**'); await page.waitForTimeout(500);
  await page.getByRole('button',{name:/Prepare December 2026 report/}).click(); await page.waitForTimeout(5000);
  log('MPR ok: '+(await L.lines(page,/progress|attended|Classes/i,5000)).slice(0,6).join(' / '));
  await L.shot(page,'monthly-progress-report-X-014','R12-01-preview');
  log(JSON.stringify((await L.buttons(page)).filter(b=>/Send|Back|Cancel|report/i.test(b))));
}

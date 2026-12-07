export default async function({coach:page,L,log,q}){
  // B5-6 fail closed: names query fails -> no report text, no send. Route faults on rest/v1/students.
  await page.reload({waitUntil:'networkidle'}); await page.getByRole('tab',{name:'Today',exact:true}).waitFor({timeout:30000});
  await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(2000);
  await page.getByRole('button',{name:'View profile for Ria Q56 Test',exact:true}).click(); await page.waitForTimeout(3500);
  const hits=[]; await page.route('**/rest/v1/students**',r=>{ hits.push(r.request().method()+' '+r.request().url().replace(/^https:\/\/[^/]+/,'').slice(0,80)); r.abort('failed'); });
  await page.getByRole('button',{name:/^Prepare December 2026 report/}).click(); await page.waitForTimeout(4000);
  const t=await L.text(page,14000); const a=t.indexOf('Child card: monthly'); log('students-aborts='+hits.length+' '+hits.slice(0,2).join(' ; ')); log(t.slice(a,a+900).replace(/\n+/g,' / ')); log('send btn='+await page.getByRole('button',{name:/Send/i}).filter({hasText:'report'}).count()+' report text visible='+/progress for Ria/.test(t));
  await L.shot(page,'child-card-SC-B5-6','01-names-query-aborted'); await page.unroute('**/rest/v1/students**');
  // empty month: November (nothing recorded) with a flagged / valid Next line
  await page.getByRole('button',{name:/^Prepare November 2026 report/}).click().catch(()=>{}); await page.waitForTimeout(3500);
  const t2=await L.text(page,14000); const b=t2.indexOf('Child card: monthly'); log('NOV: '+t2.slice(b,b+900).replace(/\n+/g,' / ')); await L.shot(page,'child-card-SC-016','01-november-empty');
}

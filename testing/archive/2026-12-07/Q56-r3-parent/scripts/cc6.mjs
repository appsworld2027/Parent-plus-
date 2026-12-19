export default async function({coach:page,L,log,q}){
  await page.goto(L.BASE,{waitUntil:'domcontentloaded'}); await page.getByRole('tab',{name:'Students'}).waitFor({timeout:40000}); await page.getByRole('tab',{name:'Students'}).click(); await page.waitForTimeout(1500); await page.getByRole('button',{name:'View profile for Ria Q56 Test',exact:true}).click(); await page.waitForTimeout(3500);
  await page.route('**/rest/v1/class_sessions?**',r=>r.abort('failed')); const t0=Date.now(); await page.getByRole('button',{name:/^Prepare December 2026 report/}).click();
  for(const s of [5,10,20,30]){ await page.waitForTimeout(Math.max(0,s*1000-(Date.now()-t0))); const t=await L.text(page,14000); const a=t.indexOf('November 2026'); log(`+${s}s: `+t.slice(a,a+160).replace(/\n+/g,' / ')); }
  await L.shot(page,'coach-plus-child-card-X-009','class_sessions-abort-30s');
  await page.unroute('**/rest/v1/class_sessions?**'); await page.getByRole('button',{name:/^Prepare December 2026 report/}).click(); await page.waitForTimeout(4000); log('recovered: '+/progress for Ria/.test(await L.text(page,14000)));
}

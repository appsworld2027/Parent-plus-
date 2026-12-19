export default async function({coach:page,L,log,q}){
  await page.goto(L.BASE,{waitUntil:'domcontentloaded'}); await page.getByRole('tab',{name:'Students'}).waitFor({timeout:40000}); await page.getByRole('tab',{name:'Students'}).click(); await page.waitForTimeout(1500); await page.getByRole('button',{name:'View profile for Ria Q56 Test',exact:true}).click(); await page.waitForTimeout(3500);
  await page.route('**/rest/v1/students**',r=>r.abort('failed')); const t0=Date.now(); await page.getByRole('button',{name:/^Prepare December 2026 report/}).click();
  for(const s of [4,12,20]){ await page.waitForTimeout(Math.max(0,s*1000-(Date.now()-t0))); const t=await L.text(page,14000); const a=t.indexOf('November 2026'); log(`+${s}s: `+t.slice(a,a+140).replace(/\n+/g,' / ')+' | reportText='+/progress for Ria/.test(t)); }
  await L.shot(page,'child-card-SC-B5-6','02-names-aborted-20s'); await page.unroute('**/rest/v1/students**');
}

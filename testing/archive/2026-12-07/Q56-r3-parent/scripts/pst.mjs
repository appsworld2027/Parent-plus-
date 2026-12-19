export default async function({parent:page,L,log,q}){
  await page.goto(L.BASE+'/parent',{waitUntil:'domcontentloaded'}); await page.getByRole('tab',{name:'Parent Home',exact:true}).click(); await page.getByRole('tab',{name:'Choose child Ria Q56 Test',exact:true}).click(); await page.getByText('updates from your coaches').first().waitFor({timeout:40000}); await page.waitForTimeout(1500);
  await page.getByText('updates from your coaches').first().scrollIntoViewIfNeeded(); await page.evaluate(()=>{ const e=[...document.querySelectorAll('*')].find(x=>x.children.length===0&&/updates? from your coaches/.test(x.textContent)); e&&e.scrollIntoView({block:'start'}); });
  for(const id of ['child-progress-timeline-SC-005','child-progress-timeline-X-007','child-progress-timeline-X-021']) await L.shot(page,id,'01-three-updates-count');
  const t=await L.text(page,5000); log((t.match(/\d+ updates? from your coaches/)||[''])[0]+' | headings: '+(t.match(/December 2026/g)||[]).length);
  // empty child
  await page.getByRole('tab',{name:'Choose child Vp390 Q56 Test',exact:true}).click(); await page.waitForTimeout(3000); const t2=await L.text(page,3000); log('empty child: count line='+/updates? from your coaches/.test(t2)+' month heading='+/December 2026/.test(t2)+' empty card='+/little breakthroughs/.test(t2));
  for(const id of ['child-progress-timeline-SC-006','child-progress-timeline-X-007','child-progress-timeline-X-021']) await L.shot(page,id,'02-empty-child');
  await page.getByRole('tab',{name:'Choose child Ria Q56 Test',exact:true}).click(); await page.waitForTimeout(1500);
  // loading state: delay the feed
  await page.route('**/rest/v1/parent_feedback_feed**',async r=>{ await new Promise(x=>setTimeout(x,6000)); r.continue(); });
  await page.getByRole('button',{name:'Refresh',exact:true}).first().click(); await page.waitForTimeout(1500); const t3=await L.text(page,3500); log('loading: '+t3.slice(t3.indexOf('From coaches'),t3.indexOf('From coaches')+200).replace(/\n+/g,' / ')); await L.shot(page,'child-progress-timeline-X-007','03-loading'); await page.waitForTimeout(6000); await page.unroute('**/rest/v1/parent_feedback_feed**');
}

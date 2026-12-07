export default async function({page,L,log}){
  await page.getByRole('tab',{name:'Today',exact:true}).click(); await page.waitForTimeout(2500);
  const reqs=[]; page.on('request',r=>{ if(/coach_private_lessons/.test(r.url())&&r.method()!=='GET'&&r.method()!=='OPTIONS') reqs.push(r.method()); });
  const lab=await page.evaluate(()=>[...document.querySelectorAll('input')].map(e=>e.getAttribute('aria-label')||e.placeholder).filter(Boolean));
  log(JSON.stringify(lab));
  const d=page.getByLabel('Date',{exact:true}).first(); await d.scrollIntoViewIfNeeded();
  await d.fill('2026-02-30');
  await page.getByLabel('Start',{exact:true}).first().fill('18:00'); await page.getByLabel('End',{exact:true}).first().fill('19:00');
  await page.getByLabel(/Where or what/).first().fill('Studio A');
  await page.getByRole('button',{name:'Add to My Week'}).click(); await page.waitForTimeout(2500);
  const t=await L.text(page,4000); const i=t.indexOf('Add your own slot');
  log('IMPOSSIBLE DATE: '+t.slice(i,i+400).replace(/\n/g,' | ')); log('write requests='+reqs.length);
  log('SHOT '+await L.shot(page,'QA-DEF-1910','impossible-date'));
}

export default async function({page,L,log}){
  const wk=async()=>{ const t=await L.text(page,6000); const i=t.indexOf('My week'); const j=t.indexOf('Add your own slot',i); return t.slice(i+10,j).replace(/\n/g,' | '); };
  await page.getByRole('tab',{name:'Today',exact:true}).click(); await page.waitForTimeout(10000);
  log('WEEK (device tz=LA): '+await wk()); await L.shot(page,'coach-plus-week-fees-unwell-X-065','01-myweek-2330-0030-tzLA');
  const add=async(d,s,e,w)=>{ await page.getByRole('textbox',{name:'Date'}).first().fill(d); await page.getByRole('textbox',{name:'Start'}).first().fill(s); await page.getByRole('textbox',{name:'End'}).first().fill(e); await page.getByRole('textbox',{name:'Where or what'}).first().fill(w); await page.getByRole('button',{name:'Add to My Week'}).click(); await page.waitForTimeout(3500); };
  log('inputs: '+JSON.stringify(await page.locator('input').evaluateAll(es=>es.filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||e.placeholder||'?').slice(0,30)))));
  await add('2026-12-08','16:30','17:30','QA overlap slot'); log('AFTER overlap: '+await wk()); await L.shot(page,'coach-plus-week-fees-unwell-MW-02-V2','01-clash-overlap');
  await add('2026-12-08','17:00','18:00','QA back-to-back slot'); log('AFTER b2b: '+await wk()); await L.shot(page,'coach-plus-week-fees-unwell-MW-02-V2','02-back-to-back');
  await add('2026-12-07','21:30','22:15','QA over cancelled'); log('AFTER over-cancelled: '+await wk()); await L.shot(page,'coach-plus-week-fees-unwell-MW-02','01-cancelled-no-clash');
  await add('2026-12-09','16:10','17:00','Other place hall'); log('AFTER 2nd overlap diff place: '+await wk());
  await add('2026-12-10','10:00','11:00','Slot A'); await add('2026-12-10','11:15','12:00','Slot B different place'); log('AFTER 15-min gap: '+await wk()); await L.shot(page,'coach-plus-week-fees-unwell-MW-02-V2','03-travel-warning');
}

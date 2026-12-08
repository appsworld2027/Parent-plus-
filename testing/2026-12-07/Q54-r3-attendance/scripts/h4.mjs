export async function openClass(page,L,time='16:00'){
  const d=page.getByRole('button',{name:'Discard changes',exact:true}); if(await d.count()) await d.click();
  const bk=page.getByRole('button',{name:'Back to classes',exact:true}); if(await bk.count()){ await bk.click(); await page.waitForTimeout(500); if(await d.count()) await d.click(); }
  await page.getByRole('tab',{name:'Today',exact:true}).click(); await page.waitForTimeout(2500);
  await page.getByRole('button',{name:new RegExp('Open attendance for Weekday U14 at '+time)}).click(); await page.waitForTimeout(3500);
}
export const checked=(page)=>page.locator('[role=radio][aria-checked=true]').evaluateAll(es=>es.map(e=>e.getAttribute('aria-label').replace(': ','=')).join(', '));

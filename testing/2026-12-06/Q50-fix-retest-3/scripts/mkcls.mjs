export default async function({page,L,log}){
  for(const [s,e] of [['16:00','17:00'],['18:00','19:00']]){
    await page.getByRole('tab',{name:'Schedule',exact:true}).click(); await page.waitForTimeout(2000);
    await page.getByRole('button',{name:'Add a class'}).click(); await page.waitForTimeout(1200);
    await page.getByLabel('Start time (HH:MM, 24 hour)').fill(s); await page.getByLabel('End time (HH:MM, 24 hour)').fill(e);
    await page.getByRole('button',{name:'Save class'}).click(); await page.waitForTimeout(4000);
    log(s+' saved? '+(await L.text(page,600)).split('\n').filter(l=>/saved|class/i.test(l)).slice(0,4).join(' | '));
  }
  await page.getByRole('tab',{name:'Today',exact:true}).click(); await page.waitForTimeout(5000);
  await L.shot(page,'today','01-before'); const t=await L.text(page,3500); log(t);
  log(JSON.stringify(await page.locator('button').evaluateAll(es=>es.filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||e.innerText).trim().slice(0,40)))));
}

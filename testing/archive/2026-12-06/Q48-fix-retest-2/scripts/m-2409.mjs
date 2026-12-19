export default async function({page,L,log}){
  const {openBatch}=await import(new URL('./nav.mjs?'+Date.now(),import.meta.url)); await openBatch(page);
  log((await L.text(page,500)));
  for (const [n,ph] of [['Trial Ten','9000000202'],['Trial Short','12345'],['Trial None','']]) {
    await page.getByRole('button',{name:'Add a trial request'}).scrollIntoViewIfNeeded(); await page.getByRole('button',{name:'Add a trial request'}).click();
    await page.waitForTimeout(500);
    const sel=page.getByLabel('Trial batch'); if(await sel.count()) await sel.selectOption({index:1}).catch(()=>{});
    await page.getByLabel('Trial child name').fill(n);
    await page.getByLabel('Trial guardian phone').fill(ph);
    await page.getByRole('button',{name:'Save trial request'}).click(); await page.waitForTimeout(3000);
    log(n+': '+(await L.text(page,3000)).split('\n').filter(l=>/saved|Could not|Trial|batch/i.test(l)).slice(0,6).join(' | '));
  }
  for (const n of ['Trial Ten','Trial Short','Trial None']) { const b=page.getByRole('button',{name:'Decline '+n}); if(await b.count()){ await b.click(); await page.waitForTimeout(2500);} else log('no decline btn '+n); }
  const t=await L.text(page,6000);
  for (const n of ['Trial Ten','Trial Short','Trial None']) { const i=t.indexOf(n+' ·'); log('ROW '+n+': '+(i<0?'(missing)':t.slice(i,i+260).replace(/\n/g,' | '))); }
  log('SHOT '+await L.shot(page,'QA-DEF-2409','trial-rows'));
}

export default async function({page,L,log}){
  await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(2000);
  const sb=page.getByRole('button',{name:'Students',exact:true}); if(await sb.count()) await sb.click(); await page.waitForTimeout(1500);
  await page.getByRole('button',{name:'View profile for Kiara Test'}).click(); await page.waitForTimeout(2500);
  const row=async()=>{ const t=await L.text(page,6000); const i=t.indexOf('Clay Juniors'); return t.slice(i,i+300).replace(/\n/g,' | '); };
  log('BEFORE: '+await row());
  await page.getByRole('button',{name:'Leave Clay Juniors'}).click(); await page.waitForTimeout(800);
  await page.getByLabel(/Last class date in Clay Juniors/).fill('2026-12-31');
  await page.getByRole('button',{name:'Confirm leaving Clay Juniors'}).click(); await page.waitForTimeout(3500);
  log('AFTER LEAVE(future): '+await row());
  log('undo btn count '+await page.getByRole('button',{name:'Undo leaving Clay Juniors'}).count());
  log('SHOT '+await L.shot(page,'QA-DEF-2007','future-leave-with-undo'));
  await page.getByRole('button',{name:'Undo leaving Clay Juniors'}).click(); await page.waitForTimeout(3500);
  log('AFTER UNDO: '+await row());
  log('leave btn back '+await page.getByRole('button',{name:'Leave Clay Juniors'}).count()+' undo '+await page.getByRole('button',{name:'Undo leaving Clay Juniors'}).count());
  log('SHOT '+await L.shot(page,'QA-DEF-2007','after-undo'));
  // today leave date
  await page.getByRole('button',{name:'Leave Clay Juniors'}).click(); await page.waitForTimeout(800);
  await page.getByLabel(/Last class date in Clay Juniors/).fill('2026-12-06');
  await page.getByRole('button',{name:'Confirm leaving Clay Juniors'}).click(); await page.waitForTimeout(3500);
  log('AFTER LEAVE(today): '+await row()); log('undo btn count(today) '+await page.getByRole('button',{name:'Undo leaving Clay Juniors'}).count());
  log('SHOT '+await L.shot(page,'QA-DEF-2007','today-leave'));
  if(await page.getByRole('button',{name:'Undo leaving Clay Juniors'}).count()){ await page.getByRole('button',{name:'Undo leaving Clay Juniors'}).click(); await page.waitForTimeout(3500); log('AFTER UNDO(today): '+await row()); }
}

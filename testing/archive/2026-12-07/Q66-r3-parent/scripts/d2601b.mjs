export default async function({page,L,log}){
  const ID='QA-DEF-2601'; const ev=[]; L.trace(page,ev,/rpc\/save_class_attendance/);
  await page.getByRole('tab',{name:'Schedule',exact:true}).click(); await page.waitForTimeout(2500);
  await page.getByRole('button',{name:'Jump to a date'}).click(); await page.waitForTimeout(800);
  await page.getByLabel('Class date (YYYY-MM-DD)').fill('2026-12-31'); await page.getByRole('button',{name:'Show date'}).click(); await page.waitForTimeout(2500);
  await L.shot(page,ID,'01-schedule-31dec'); log('31 Dec card: '+(await L.lines(page,/Clay Twins|Scheduled|Completed|18:00/)).slice(0,6).join(' | '));
  await page.getByRole('button',{name:'Attendance for Clay Twins at 18:00'}).click(); await page.waitForTimeout(3500);
  await L.shot(page,ID,'02-attendance-31dec'); log('attendance screen: '+(await L.text(page,1500)).split('\n').slice(0,25).join(' | '));
  const all=page.getByRole('button',{name:'Mark all present'});
  if(await all.count()){ await all.click(); await page.waitForTimeout(800); }
  const sv=page.getByRole('button',{name:'Save attendance to class'});
  log('save button count '+await sv.count()+' disabled '+(await sv.count()? await sv.first().isDisabled():'-'));
  if(await sv.count() && !(await sv.first().isDisabled())){ await sv.first().click(); await page.waitForTimeout(5000); }
  await L.shot(page,ID,'03-after-save-31dec'); log('after save: '+(await L.lines(page,/attendance|class day|saved|could not|opens|refused/i,3000)).slice(0,8).join(' | '));
  log('RPC: '+ev.join('\n'));
  await page.getByRole('tab',{name:'Schedule',exact:true}).click(); await page.waitForTimeout(2500);
  await page.getByRole('button',{name:'Jump to a date'}).click(); await page.waitForTimeout(800);
  await page.getByLabel('Class date (YYYY-MM-DD)').fill('2026-12-31'); await page.getByRole('button',{name:'Show date'}).click(); await page.waitForTimeout(2500);
  await L.shot(page,ID,'04-schedule-31dec-after'); log('31 Dec card after: '+(await L.lines(page,/Scheduled|Completed|18:00/)).slice(0,6).join(' | '));
}

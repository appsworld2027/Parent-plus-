export default async function({page,L,log}){
  const ID='QA-DEF-2601'; const ev=[]; L.trace(page,ev,/rpc\/save_class_attendance/);
  await page.getByRole('tab',{name:'Schedule',exact:true}).click(); await page.waitForTimeout(2500);
  await page.getByRole('button',{name:'Attendance for Clay Twins at 17:00'}).click(); await page.waitForTimeout(3500);
  await L.shot(page,ID,'05-today-1700-attendance'); log('screen: '+(await L.lines(page,/attendance|opens|marked|Ria|Aarav|Kiara/i,2500)).slice(0,10).join(' | '));
  log(JSON.stringify(await L.buttons(page)));
  const all=page.getByRole('button',{name:'Mark all present'}); if(await all.count()){ await all.click(); await page.waitForTimeout(800); }
  const sv=page.getByRole('button',{name:'Save attendance to class'}); if(await sv.count()){ await sv.first().click(); await page.waitForTimeout(5000); }
  await L.shot(page,ID,'06-today-1700-after-save'); log('after save: '+(await L.lines(page,/attendance|saved|could not|opens/i,3000)).slice(0,8).join(' | '));
  log('RPC: '+ev.join('\n'));
  await page.getByRole('tab',{name:'Schedule',exact:true}).click(); await page.waitForTimeout(3000);
  await L.shot(page,ID,'07-schedule-today-after-save'); log('today card after save at '+new Date().toISOString()+': '+(await L.lines(page,/Scheduled|Completed|17:00/)).slice(0,6).join(' | '));
}

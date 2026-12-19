export default async function({page,L,log}){
  const goStudents=async()=>{ await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(1500); const sb=page.getByRole('button',{name:'Students',exact:true}); if(await sb.count()) await sb.click(); await page.waitForTimeout(800); };
  // 2005
  await goStudents();
  await page.getByRole('button',{name:'Add a student',exact:true}).click();
  await page.getByLabel('Student name',{exact:true}).fill('Ria Sen');
  await page.getByLabel('Guardian name',{exact:true}).fill('Guardian of Ria Sen second');
  await page.getByLabel('Guardian email',{exact:true}).fill('qa-q50-r2101-g-ria2@example.test');
  const cb=page.getByRole('checkbox',{name:/Clay Juniors/}).first(); if(await cb.count()) await cb.click();
  await page.getByRole('button',{name:'Save student',exact:true}).click(); await page.waitForTimeout(2500);
  const t1=await L.text(page,2500); await L.shot(page,'QA-DEF-2005','01-first-save');
  log('2005 first save warning: '+JSON.stringify(t1.match(/Another child is already called[^\n]*/g)||[])+' | saved msg: '+/Student saved/.test(t1));
  await page.getByRole('button',{name:'Save student',exact:true}).click(); await page.waitForTimeout(3500);
  const t2=await L.text(page,2500); await L.shot(page,'QA-DEF-2005','02-second-save');
  log('2005 second save: '+JSON.stringify(t2.match(/Student saved[^\n]*/g)||[])+' ; Ria Sen rows: '+((await page.getByRole('button',{name:'View profile for Ria Sen'}).count())));
  // 2006
  await goStudents();
  await page.getByRole('button',{name:'View profile for Aarav Test',exact:true}).click(); await page.waitForTimeout(2000);
  const pb=page.getByRole('button',{name:/^Pause/}).first(); log('pause buttons: '+await pb.count());
  await pb.click(); await page.waitForTimeout(1000);
  log('2006 Aarav form open: '+/Pause Aarav Test in/.test(await L.text(page,3000))); await L.shot(page,'QA-DEF-2006','01-aarav-pause-open');
  await page.getByRole('button',{name:'Back to students',exact:true}).click().catch(()=>{}); await page.waitForTimeout(1500);
  if(!(await page.getByRole('button',{name:'View profile for Kiara Test'}).count())) await goStudents();
  await page.getByRole('button',{name:'View profile for Kiara Test',exact:true}).click(); await page.waitForTimeout(2000);
  const tk=await L.text(page,3000); await L.shot(page,'QA-DEF-2006','02-kiara-detail');
  log('2006 Kiara detail shows "Pause Kiara Test in" form: '+/Pause Kiara Test in/.test(tk)+' ; profile heading present: '+/Kiara Test/.test(tk));
}

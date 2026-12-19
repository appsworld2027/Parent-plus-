export default async function({S,L,log}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const ev=[]; L.trace(page,ev,/rpc\/.*class|class_sessions/); 
 const state=async()=> (await L.text(page,8000)).split('\n').filter(l=>/Choose|Enter|must|after|valid|Could not|saved|Class saved/i.test(l)&&!/Weekly/.test(l)).slice(0,5).join(' | ');
 await page.reload({waitUntil:'networkidle'}).catch(()=>{}); await L.waitToday(page); await H.sched(page); await page.getByRole('button',{name:'Add a class'}).click(); await page.waitForTimeout(800);
 const save=async(l,idx)=>{ await page.getByRole('button',{name:'Save class'}).click(); await page.waitForTimeout(2500); log(l+': '+await state()); await H.shots(page,['schedule-changes-X-029'],idx+'-'+l.replace(/\W+/g,'-').slice(0,28)); };
 await save('no batch chosen','01');
 await page.getByLabel('Class batch').selectOption({label:'Saturday U12'}); await page.getByLabel('Start date (YYYY-MM-DD)').fill(''); await save('empty date','02');
 await page.getByLabel('Start date (YYYY-MM-DD)').fill('2026-12-19'); await page.getByLabel('Start time (HH:MM, 24 hour)').fill('18:00'); await page.getByLabel('End time (HH:MM, 24 hour)').fill('17:00'); await save('end before start','03');
 await page.getByLabel('Start time (HH:MM, 24 hour)').fill('16:00'); await page.getByLabel('End time (HH:MM, 24 hour)').fill(''); await save('empty end time','04');
 await page.getByLabel('Class room or location').fill('x'.repeat(300)); await page.getByLabel('End time (HH:MM, 24 hour)').fill('17:00'); await save('room 300 chars','05');
 log(ev.filter(e=>/POST|REQ.*rpc/.test(e)).join('\n').slice(0,800)); }

export default async function({S,L,log}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const ev=[]; L.trace(page,ev,/rpc\/save_class/);
 const msg=async()=> (await L.text(page,16000)).split('\n').filter(l=>/saved|overlap|Overlap|already|before|after|past|Choose|must|Enter|clash|conflict|warning|Warning|duplicate|exists/i.test(l)&&!/Weekly/.test(l)).slice(0,5).join(' | ');
 const form=async(o)=>{ await H.sched(page); await page.getByRole('button',{name:'Add a class'}).click(); await page.waitForTimeout(600); if(o.batch!==null) await page.getByLabel('Class batch').selectOption({label:o.batch||'Sunrise Under-10'}).catch(()=>{}); await page.getByLabel('Start date (YYYY-MM-DD)').fill(o.date); await page.getByLabel('Start time (HH:MM, 24 hour)').fill(o.start); await page.getByLabel('End time (HH:MM, 24 hour)').fill(o.end); if(o.room) await page.getByLabel('Class room or location').fill(o.room); };
 const save=async()=>{ await page.getByRole('button',{name:'Save class'}).click(); await page.waitForTimeout(3000); };
 // N: past date
 await form({date:'2026-12-01',start:'16:00',end:'17:00'}); await save(); log('PAST: '+await msg()); await H.shots(page,['schedule-changes-CP11.3-N'],'01-past-date');
 await form({date:'2026-12-12',start:'17:00',end:'16:00'}); await save(); log('END<START: '+await msg()); await H.shots(page,['schedule-changes-CP11.3-N'],'02-end-before-start');
 await form({date:'2026-12-08',start:'16:00',end:'17:00',room:'Studio A'}); await save(); log('DUPLICATE: '+await msg()); await H.shots(page,['schedule-changes-CP11.3-N'],'03-exact-duplicate');
 // B: overlap same room, different batch
 await form({batch:'Saturday U12',date:'2026-12-08',start:'16:30',end:'17:30',room:'Studio A'}); await save(); log('OVERLAP 1st save: '+await msg()); await H.shots(page,['schedule-changes-CP11.3-B'],'01-overlap-first-save');
 await save(); log('OVERLAP 2nd save: '+await msg()); await H.shots(page,['schedule-changes-CP11.3-B'],'02-overlap-second-save');
 // X-029 no batch chosen / malformed
 await form({batch:null,date:'2026-12-14',start:'16:00',end:'17:00'}); await page.getByLabel('Class batch').selectOption({index:0}).catch(()=>{}); await save(); log('NO BATCH: '+await msg()); await H.shots(page,['schedule-changes-X-029'],'01-no-batch');
 await form({date:'2026-13-45',start:'25:99',end:'abc'}); await save(); log('MALFORMED: '+await msg()); await H.shots(page,['schedule-changes-X-029'],'02-malformed');
 log(ev.filter(e=>/DONE/.test(e)).map(e=>e.slice(0,120)).join('\n'));
}

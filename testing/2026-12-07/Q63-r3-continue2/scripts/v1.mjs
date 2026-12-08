export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const ev=[]; L.trace(page,ev,/rpc\/|class_reschedules/);
 await H.openBatch(page,'Sunrise Under-10'); let t=await L.text(page,30000); let i=t.indexOf('Venue and rent'); log('VENUE: '+t.slice(i,i+900).split('\n').join(' | '));
 log('BEFORE hist: '+(t.match(/No rescheduled classes\.?|Class time changes[^\n]*/g)||[]).join(' | '));
 // edit the 14 Dec 10:00 class to 11:00
 await H.jump(page,'2026-12-14'); await page.getByRole('button',{name:'Edit class Sunrise Under-10 at 10:00'}).click(); await page.waitForTimeout(1200);
 log('EDIT CTRL: '+JSON.stringify(await H.controls(page)).slice(0,500));
 await page.getByLabel('Start time (HH:MM, 24 hour)').fill('11:00'); await page.getByLabel('End time (HH:MM, 24 hour)').fill('12:00'); await page.getByRole('button',{name:'Save class'}).click(); await page.waitForTimeout(3500);
 log('SAVED: '+(await L.lines(page,/saved|could/i,6000)).slice(0,3).join('|'));
 await H.openBatch(page,'Sunrise Under-10'); t=await L.text(page,30000); i=t.search(/Reschedul|Time changes|moved/i); log('HISTORY: '+t.slice(Math.max(0,i-60),i+500).split('\n').join(' | '));
 await page.getByText(/Reschedul|time changes/i).first().scrollIntoViewIfNeeded().catch(()=>{}); await H.shots(page,['venue-reschedule-history-SC-010','venue-reschedule-history-SC-009','venue-reschedule-history-Q7-005'],'01-history-after-edit');
 log(ev.filter(e=>/REQ POST/.test(e)).map(e=>e.slice(0,200)).join('\n'));
}

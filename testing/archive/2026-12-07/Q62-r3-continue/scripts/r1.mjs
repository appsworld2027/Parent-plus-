export default async function({S,L,log}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page;
 const rem=async()=> (await page.getByRole('button',{name:/^Remind families about/}).count());
 await page.reload({waitUntil:'networkidle'}); await L.waitToday(page);
 await H.day(page,'Sat, 12 Dec'); log('Sat 12 Dec (cancelled class) classes: '+(await L.text(page,6000)).split('\n').filter(l=>/Cancelled|Scheduled|Remind|Send notice/).join(' | ')+' remind buttons='+await rem()); await H.shots(page,['class-reminders-X-029'],'01-cancelled-class-no-remind');
 // boundary
 await page.clock.install({time:new Date('2026-12-07T17:29:00Z')}); await page.reload({waitUntil:'domcontentloaded'}); await L.waitToday(page); await H.day(page,'Mon, 7 Dec');
 log('Class 23:00 IST viewed at 22:59 (1 min before): remind buttons='+await rem()+' '+(await L.text(page,6000)).split('\n').filter(l=>/23:00/.test(l)).slice(0,3).join(' | ')); await H.shots(page,['class-reminders-X-030'],'01-viewed-1min-before-start');
 await page.clock.fastForward(120000); await page.getByRole('button',{name:'Tue, 8 Dec',exact:true}).click(); await page.waitForTimeout(1500); await page.getByRole('button',{name:'Mon, 7 Dec',exact:true}).click(); await page.waitForTimeout(2500);
 log('Same class viewed at 23:01 (1 min after start): remind buttons='+await rem()+' '+(await L.text(page,6000)).split('\n').filter(l=>/23:00|Attendance for/.test(l)).slice(0,3).join(' | ')); await H.shots(page,['class-reminders-X-030'],'02-viewed-1min-after-start');
}

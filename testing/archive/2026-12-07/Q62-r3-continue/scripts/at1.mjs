export default async function({S,L,log}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const ev=[]; L.trace(page,ev,/attendance|class_session/);
 await page.reload({waitUntil:'networkidle'}).catch(()=>{}); await L.waitToday(page); await H.day(page,'Mon, 7 Dec');
 await page.getByRole('button',{name:/^Attendance for Sunrise Under-10 at 23:00/}).click(); await page.waitForTimeout(3000);
 log(JSON.stringify(await H.controls(page))); log((await L.text(page,3000)).split('\n').slice(4,30).join(' | ')); }

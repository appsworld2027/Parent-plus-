export default async function({S,L,log}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page;
 await H.day(page,'Tue, 8 Dec'); log(JSON.stringify((await H.controls(page)).filter(x=>/Restore|Reopen|Tell|Notice|Cancel|Attendance/i.test(x))));
 const b=page.getByRole('button',{name:/Restore/}).first(); if(await b.count()){ await b.click(); await page.waitForTimeout(3500); }
 log((await L.text(page,3000)).split('\n').filter(l=>/restor|Scheduled|Cancelled|on again|told|notice/i.test(l)).join(' | '));
 await H.shots(page,['schedule-changes-X-006'],'R01-restored');
}

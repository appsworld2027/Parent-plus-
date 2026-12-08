export default async function({S,L,log,mk,signIn,q}){ const H=await import('./h.mjs?'+Date.now());
 const o=await mk('coach2dev',[1280,800]); S.coach2dev.page=o.page; const page=o.page; await signIn(page,'coach',L.emailFor('coach')); log('second device signed in (desktop 1280x800)');
 await H.day(page,'Tue, 8 Dec'); const t=await H.body(page,0,80,6000); log('8 Dec: '+t.split(' | ').filter(l=>/Cancelled|Scheduled|Instructor|Sunrise|Saturday|:.*·/.test(l)).join(' | '));
 await H.shots(page,['cancel-reason-X-010','class-instructor-X-010','schedule-changes-X-006','class-reminders-X-006'],'02-second-device-8dec');
 await H.jump(page,'2026-12-10'); log('10 Dec: '+(await L.lines(page,/Cancelled|Scheduled|Holiday|Families/)).join(' | ')); await H.shots(page,['schedule-changes-X-006'],'03-second-device-10dec');
 await page.getByRole('button',{name:'Holidays'}).click(); await page.waitForTimeout(1500); log('holidays: '+(await L.lines(page,/Fictional Q53|No holidays/)).filter(l=>!/Remove/.test(l)).join(' | '));
}

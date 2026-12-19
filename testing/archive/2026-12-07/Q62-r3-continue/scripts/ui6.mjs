export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const ids=['schedule-changes-X-014','cancel-reason-X-018','class-reminders-X-014','core-classes-attendance-X-024'];
 await H.sched(page); await H.day(page,'Mon, 7 Dec');
 await page.route('**/rest/v1/class_sessions*',async r=>{ await new Promise(x=>setTimeout(x,9000)); await r.continue(); });
 await page.getByRole('button',{name:'Fri, 11 Dec',exact:true}).click(); await page.waitForTimeout(1200);
 log('LOADING text: '+(await L.text(page,3000)).split('\n').filter(l=>/Loading|Fri, 11 Dec|No classes|child/.test(l)).join(' | ')); const e=await H.shots(page,ids,'09-loading-day-classes'); 
 await page.waitForTimeout(10000); await page.unroute('**/rest/v1/class_sessions*');
 log('AFTER: '+(await L.text(page,3000)).split('\n').filter(l=>/Loading|No classes|child|Scheduled/.test(l)).join(' | '));
}

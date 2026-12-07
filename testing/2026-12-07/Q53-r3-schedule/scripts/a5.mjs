import * as H from './h.mjs';
export default async function({S,L,log,q}){ const page=S.coach.page; const ev=[]; L.trace(page,ev,/rpc\//);
 await page.getByRole('button',{name:'Tell families the class is on again'}).click(); await page.waitForTimeout(3500);
 log(await H.body(page,28,40)); await H.shots(page,['schedule-changes-SC-015'],'02-on-again-notice');
 await page.getByRole('button',{name:'Remind families about Sunrise Under-10 at 16:00'}).click(); await page.waitForTimeout(3500);
 log('REMIND: '+await H.body(page,0,45)); await H.shots(page,['class-reminders-X-006'],'01-reminder-sent');
 log(ev.filter(e=>/rpc/.test(e)&&!/safety/.test(e)).join('\n'));
 const pp=S.parent.page; await pp.getByRole('button',{name:'Refresh',exact:true}).first().click().catch(()=>{}); await pp.waitForTimeout(3000);
 log('PARENT: '+(await L.lines(pp,/Class update|reminder|Reminder|on again|tomorrow|Sunrise/i,4000)).join(' | '));
}

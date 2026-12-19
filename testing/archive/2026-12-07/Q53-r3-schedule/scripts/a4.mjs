import * as H from './h.mjs';
export default async function({S,L,log,q}){ const page=S.coach.page; const ev=[]; L.trace(page,ev,/rpc\//);
 await H.day(page,'Tue, 8 Dec');
 await page.getByRole('button',{name:'Restore class Sunrise Under-10 at 16:00'}).click(); await page.waitForTimeout(3500);
 log(await H.body(page,22,45)); log(JSON.stringify((await L.buttons(page)).slice(17,26)));
 await H.shots(page,['schedule-changes-X-006','schedule-changes-SC-015'],'01-restored'); log(ev.join('\n'));
}

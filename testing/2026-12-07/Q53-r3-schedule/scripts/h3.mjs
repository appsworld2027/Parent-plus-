export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const ev=[]; L.trace(page,ev,/rpc\//);
 await page.getByRole('button',{name:'Cancel classes',exact:true}).click(); await page.waitForTimeout(4000);
 log('MARK: '+(await L.lines(page,/holiday|Cancelled|cancel|told|Families|Saved|saved/i,14000)).slice(0,12).join(' | '));
 await page.getByText('Your holidays').scrollIntoViewIfNeeded(); await H.shots(page,['holiday-calendar-CP6.4-B'],'03-marked-and-listed');
 log((await H.controls(page)).filter(x=>/emove/.test(x)).join(' ; '));
 await page.getByRole('button',{name:/^Remove .*2026-12-10$/}).first().click(); await page.waitForTimeout(3500);
 log('after remove: '+(await L.lines(page,/holiday|removed|Remove/i,14000)).slice(0,8).join(' | ')); await H.shots(page,['holiday-calendar-CP6.4-B'],'04-after-remove');
 await H.jump(page,'2026-12-10'); log('10 Dec after: '+(await H.body(page,22,34)));await H.shots(page,['holiday-calendar-CP6.4-B'],'05-class-still-cancelled');
 log(ev.filter(e=>/REQ|DONE/.test(e)&&!/safety/.test(e)).map(e=>e.slice(0,200)).join('\n'));
}

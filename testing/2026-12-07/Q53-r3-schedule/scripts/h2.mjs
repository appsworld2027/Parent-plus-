export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const ev=[]; L.trace(page,ev,/rpc\//);
 const _l=(''+(await L.text(page,14000)).split('\n').slice(-40).filter(l=>/\d{4}|holiday|Remove|Fictional/i.test(l)).join(' | ')); log(JSON.stringify((await H.controls(page)).filter(x=>/emove|holiday/i.test(x))));
 const _=0;
 await H.jump(page,'2026-12-25'); log('25 Dec: '+(await H.body(page,22,34))); 
 // mark 10 Dec via day holiday button
 await H.day(page,'Thu, 10 Dec'); await page.getByRole('button',{name:'Holidays'}).click(); await page.waitForTimeout(1200);
 await page.getByRole('button',{name:'Mark this day as a holiday'}).click(); await page.waitForTimeout(3500);
 log('MARK: '+(await L.lines(page,/holiday|Cancelled|cancel|told/i,14000)).slice(0,10).join(' | ')); log(ev.filter(e=>/REQ|DONE/.test(e)&&!/safety/.test(e)).map(e=>e.slice(0,200)).join('\n'));
 await H.shots(page,['holiday-calendar-CP6.4-B','schedule-changes-X-006'],'03-marked-10dec');
}

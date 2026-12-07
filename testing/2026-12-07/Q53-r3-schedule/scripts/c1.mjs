export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const ev=[]; L.trace(page,ev,/rpc\//);
 await H.day(page,'Mon, 7 Dec'); log('7 Dec: '+(await L.lines(page,/·|Scheduled|Attendance for/)).join(' | '));
 await page.getByRole('button',{name:'Attendance for Sunrise Under-10 at 15:00'}).click(); await page.waitForTimeout(3000);
 log((await H.body(page,4,40))); log(JSON.stringify((await H.controls(page)).slice(3,30)));
 await H.shots(page,['core-classes-attendance-X-016'],'01-attendance-open');
}

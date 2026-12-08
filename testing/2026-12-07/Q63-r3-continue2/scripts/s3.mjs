export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page;
 for(const [d,s,e] of [['2026-12-07','08:00','09:00'],['2026-12-07','10:00','11:00'],['2026-12-07','12:00','13:00']]) log(d+s+': '+await H.addClass(page,{date:d,start:s,end:e}));
 await H.day(page,'Mon, 7 Dec'); log((await H.body(page,4,40)));
 await page.getByRole('button',{name:/Attendance for Sunrise Under-10 at 08:00/}).click(); await page.waitForTimeout(3000);
 log(await H.body(page,4,50)); log(JSON.stringify((await H.controls(page)).slice(3,40)));
}

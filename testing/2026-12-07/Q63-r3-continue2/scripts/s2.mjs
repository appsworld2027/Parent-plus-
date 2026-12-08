export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page;
 await H.jump(page,q.get('d')||'2026-11-23'); log((await H.body(page,4,30)));
 await page.getByRole('button',{name:/Attendance for Sunrise Under-10 at 16:00/}).click(); await page.waitForTimeout(3000);
 log(await H.body(page,4,45)); log(JSON.stringify((await H.controls(page)).slice(3,40)));
}

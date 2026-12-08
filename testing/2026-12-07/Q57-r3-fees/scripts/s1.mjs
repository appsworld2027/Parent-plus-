export default async function({page,L,log}){
  const p=page; await L.shiftClock(p,'2026-12-15T10:00:00+05:30'); await p.reload({waitUntil:'networkidle'}); await p.waitForTimeout(8000);
  log((await L.text(p,3500)).replace(/\n/g,' | ')); await L.shot(p,'needs-you-fees-overdue-X-010','01-today-dec15');
}

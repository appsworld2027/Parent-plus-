export default async function({parent:page,L,log,q}){
  const d=page.getByLabel('Attendance class date',{exact:true}); const ev=[];
  page.on('request',r=>{ if(/get_parent_attendance_sessions/.test(r.url())) ev.push('REQ'); });
  const snap=async(label,id,step)=>{ const t=await L.text(page,6000); const a=t.indexOf('Class attendance'); log(label+': '+t.slice(a,a+420).replace(/\n+/g,' / ')); await d.scrollIntoViewIfNeeded(); await L.shot(page,id,step); };
  await d.fill('2026-12-08'); await page.getByRole('button',{name:'Refresh attendance'}).click(); await page.waitForTimeout(3000); await snap('empty date','parent-attendance-X-023','01-empty-day');
  ev.length=0; await d.fill('08-12-2026'); await page.getByRole('button',{name:'Refresh attendance'}).click(); await page.waitForTimeout(2000); log('invalid date requests='+ev.length); await snap('invalid date','parent-attendance-X-023','02-invalid-date');
  await d.fill('2026-12-07'); await page.getByRole('button',{name:'Refresh attendance'}).click(); await page.waitForTimeout(3000); await snap('one item','parent-attendance-X-023','03-one-item');
  await page.route('**/rpc/get_parent_attendance_sessions',r=>r.fulfill({status:500,contentType:'application/json',body:'{"message":"boom"}'}));
  await page.getByRole('button',{name:'Refresh attendance'}).click(); await page.waitForTimeout(3000); await snap('500','parent-attendance-X-023','04-server-error');
  await page.unroute('**/rpc/get_parent_attendance_sessions');
  await page.route('**/rpc/get_parent_attendance_sessions',r=>r.abort('failed')); await page.getByRole('button',{name:'Refresh attendance'}).click(); await page.waitForTimeout(3000); await snap('network drop','parent-attendance-X-023','05-network'); await page.unroute('**/rpc/get_parent_attendance_sessions');
}

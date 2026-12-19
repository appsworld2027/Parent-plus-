export default async function({parent:page,L,log,q}){
  const d=page.getByLabel('Attendance class date',{exact:true});
  await page.route('**/rpc/get_parent_attendance_sessions',r=>r.abort('failed')); const t0=Date.now(); await page.getByRole('button',{name:'Refresh attendance'}).click();
  for(const s of [3,10,20,35]){ await page.waitForTimeout((s-(Date.now()-t0)/1000)*1000); const t=await L.text(page,7000); const a=t.indexOf('Class attendance'); log(`+${s}s: `+t.slice(a+110,a+330).replace(/\n+/g,' / ')); }
  await d.scrollIntoViewIfNeeded(); await L.shot(page,'parent-attendance-X-023','06-network-35s'); await page.unroute('**/rpc/get_parent_attendance_sessions');
  await page.getByRole('button',{name:'Refresh attendance'}).click(); await page.waitForTimeout(5000); const t=await L.text(page,7000); const a=t.indexOf('Class attendance'); log('recovered: '+t.slice(a+110,a+330).replace(/\n+/g,' / '));
}

export default async function({coach:page,L,log,q}){
  const sets=JSON.parse(q.get('s')||'{}');
  await page.reload({waitUntil:'networkidle'}); await page.getByRole('tab',{name:'Today',exact:true}).waitFor({timeout:30000});
  await page.getByRole('tab',{name:'Schedule',exact:true}).click(); await page.waitForTimeout(2500);
  await page.getByRole('button',{name:/Attendance for Q56 Clay Juniors at 18:00/}).first().click(); await page.waitForTimeout(3500);
  log(JSON.stringify((await L.buttons(page)).slice(3,40)));
  await page.getByRole('button',{name:'Mark all present'}).click().catch(()=>{}); for(const [n,st] of Object.entries(sets)){ await page.getByRole('radio',{name:new RegExp(n+'.*'+st,'i')}).first().click().catch(async e=>{ log('radio miss '+n+' '+st); }); }
  await page.waitForTimeout(500); await L.shot(page,'setup','att-marked');
  await page.getByRole('button',{name:/Save attendance to class/}).click(); await page.waitForTimeout(4000);
  log((await L.lines(page,/saved|marked|could not|error/i,9000)).slice(0,4).join(' | '));
}

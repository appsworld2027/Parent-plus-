export default async function({page,L,log}){
  const sum=async()=>{ const t=await L.text(page,6000); return (t.match(/\d+ class(es)? · \d+ cancelled/g)||[]).join(' / ')+' ; tiles: '+(t.match(/\d+\n(Classes today|Cancelled|Attendance saves)/g)||[]).join(',').replace(/\n/g,' '); };
  log('BEFORE: '+await sum()); await L.shot(page,'QA-DEF-3303','01-before');
  await page.getByRole('button',{name:'I cannot teach today'}).click(); await page.waitForTimeout(1800);
  log('OPEN: '+(await page.getByRole('button').evaluateAll(es=>es.map(e=>(e.getAttribute('aria-label')||e.innerText).trim()))).filter(x=>/cancel|confirm|reason|teach/i.test(x)).join(' ; '));
  await L.shot(page,'QA-DEF-3303','02-open');
  const c=page.getByRole('button',{name:/Cancel today.s classes|Cancel all|Confirm/i}).first(); await c.click(); await page.waitForTimeout(2000);
  const c2=page.getByRole('button',{name:/Cancel today.s classes|Cancel all|Confirm|Yes/i}); if(await c2.count()){ await c2.first().click(); }
  await page.waitForTimeout(5000); await L.shot(page,'QA-DEF-3303','03-after-no-reload');
  log('AFTER (no reload): '+await sum());
  await page.reload({waitUntil:'networkidle'}).catch(()=>{}); await page.getByRole('tab',{name:'Today',exact:true}).waitFor({timeout:45000}); await page.waitForTimeout(5000);
  log('AFTER RELOAD: '+await sum()); await L.shot(page,'QA-DEF-3304','04-after-reload');
}

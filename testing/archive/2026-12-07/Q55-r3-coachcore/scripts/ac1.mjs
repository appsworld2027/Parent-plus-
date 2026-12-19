const {sess,tab}=await import('./s.mjs?'+Date.now());
export default async function(env){ const {L,log,q}=env; const {page}=await sess(env,'coach'); const date=q.get('date'), dow=q.get('dow'), kia=q.get('kia')||'absent';
  await tab(page,'Schedule'); await page.getByRole('button',{name:'Add a class'}).click(); await page.waitForTimeout(1500);
  await page.getByLabel('Start date (YYYY-MM-DD)').fill(date); await page.getByLabel(/Start time/).fill(q.get('st')||'09:00'); await page.getByLabel(/End time/).fill(q.get('en')||'10:00');
  await page.getByRole('button',{name:'Save class'}).click(); await page.waitForTimeout(4000);
  log('added: '+(await L.lines(page,/Saved|saved|class|Class/i)).slice(0,5).join('|').slice(0,300));
  await tab(page,'Schedule'); await page.waitForTimeout(2000);
  await page.getByRole('button',{name:new RegExp('^(Open )?[Aa]ttendance for Clay Juniors.*'+(q.get('st')||'09:00'))}).first().click(); await page.waitForTimeout(2500);
  for(const [n,s] of [['Ria Test',q.get('ria')||'present'],['Aarav Test','present'],['Kiara Test',kia]]) await page.getByRole('radio',{name:`${n}: ${s}`,exact:true}).click();
  await page.getByRole('button',{name:'Save attendance to class'}).click(); await page.waitForTimeout(5000);
  log((await L.lines(page,/Attendance saved to your class/)).join('|').slice(0,200));
}

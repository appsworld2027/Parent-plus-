export default async function({pages,L,log}){ const page=pages.coach2;
  await page.getByLabel('Class name',{exact:true}).fill('Q58 Solo Batch'); await page.getByLabel('Start time today (24-hour)',{exact:true}).fill('17:00');
  await page.getByLabel('First names, one per line',{exact:true}).fill('Ria Q58 Test');
  await page.getByRole('button',{name:'Create my class',exact:true}).click(); await page.waitForTimeout(6000);
  await page.getByRole('tab',{name:'Today',exact:true}).click(); await page.waitForTimeout(2500);
  const t=await L.text(page,3500); const i=t.indexOf('Needs you'); log(t.slice(i,i+200).replace(/\n/g,' | '));
  await L.shot(page,'coach-needs-you-SC-002','01-one-child'); }

export default async function({page,L,log}){
  const ID='QA-DEF-2504';
  await page.getByText('☰',{exact:true}).first().click(); await page.waitForTimeout(1000);
  await page.getByText('Support and safety',{exact:true}).first().click(); await page.waitForTimeout(3000);
  await page.getByLabel('Case summary').fill('Q50 fictional urgent case one');
  await page.getByText('safety',{exact:true}).click();
  const u=page.getByText(/Urgency: normal/); if(await u.count()) await u.click();
  await page.getByRole('button',{name:'Add case',exact:true}).click(); await page.waitForTimeout(4500);
  await L.shot(page,ID,'01-case-open'); log('AFTER ADD\n'+(await L.text(page,2500)).split('\n').filter(l=>/case|urgen|SC-/i.test(l)).join(' | '));
  await page.getByRole('tab',{name:'Today',exact:true}).click(); await page.waitForTimeout(6000);
  const t1=await L.text(page,4000); await L.shot(page,ID,'02-today-before-close'); log('TODAY BEFORE CLOSE urgent notice: '+(t1.match(/Urgent case[^\n]*/g)||[]).join(' | '));
  await page.getByText('☰',{exact:true}).first().click(); await page.waitForTimeout(1000);
  await page.getByText('Support and safety',{exact:true}).first().click(); await page.waitForTimeout(3500);
  for(let i=0;i<5;i++){ const b=page.getByRole('button',{name:'No action needed'}).first(); if(!(await b.count()))break; await b.click(); await page.waitForTimeout(3000); }
  await L.shot(page,ID,'03-closed'); log('AFTER CLOSE\n'+(await L.text(page,2500)).split('\n').filter(l=>/case|closed|SC-/i.test(l)).join(' | '));
  await page.reload({waitUntil:'networkidle'}).catch(()=>{}); await page.getByRole('tab',{name:'Today',exact:true}).waitFor({timeout:45000}); await page.waitForTimeout(6000);
  const t2=await L.text(page,4000); await L.shot(page,ID,'04-today-after-close'); log('TODAY AFTER CLOSE urgent notice: '+JSON.stringify(t2.match(/Urgent case[^\n]*/g)||[]));
}

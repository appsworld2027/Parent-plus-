export default async function({S,L,log}){
  const page=S.coach.page; await page.reload({waitUntil:'networkidle'}); await L.waitToday(page);
  await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(2500);
  log(JSON.stringify((await L.buttons(page)).slice(0,25)));
  const v=page.getByRole('button',{name:'View profile for Ria Test',exact:true}); if(await v.count()) await v.click(); await page.waitForTimeout(3000);
  const r=page.getByRole('button',{name:'Refresh Parent requests'}); if(await r.count()) {await r.click(); await page.waitForTimeout(2500);}
  await page.getByRole('checkbox',{name:'I verified the guardian and child match for Ria Test',exact:true}).click();
  await page.getByRole('button',{name:'Approve Parent connection for Ria Test',exact:true}).click();
  await page.getByText('Connection approved. Previously shared feedback is now available to this parent.',{exact:true}).waitFor({timeout:30000}); log('approved');
}

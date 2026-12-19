export default async function({S,L,log}){ const page=S.coach.page;
  await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(2000);
  const sb=page.getByRole('button',{name:'Students',exact:true}); if(await sb.count()) await sb.click();
  if(await page.getByRole('button',{name:'View profile for Ria Test',exact:true}).count()){ await page.getByRole('button',{name:'View profile for Ria Test',exact:true}).click(); await page.waitForTimeout(3000);} await page.getByRole('button',{name:'Refresh Parent requests',exact:true}).click().catch(()=>{}); await page.waitForTimeout(2500);
  await page.getByRole('checkbox',{name:'I verified the guardian and child match for Ria Test',exact:true}).click();
  await page.getByRole('button',{name:'Approve Parent connection for Ria Test',exact:true}).click();
  await page.getByText('Connection approved. Previously shared feedback is now available to this parent.',{exact:true}).waitFor({timeout:30000}); log('approved');
  const box=page.getByLabel('Message',{exact:true}); await box.waitFor({timeout:30000});
  await box.fill('Q51 fictional coach message for Ria Test family.'); await page.getByRole('button',{name:'Send message',exact:true}).click(); await page.waitForTimeout(3000); log('coach message sent');
}

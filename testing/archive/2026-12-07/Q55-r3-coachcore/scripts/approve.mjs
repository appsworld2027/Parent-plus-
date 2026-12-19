const {sess}=await import('./s.mjs?'+Date.now());
export default async function(env){ const {L,log}=env; const {page}=await sess(env,'coach');
  await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(2000);
  const sb=page.getByRole('button',{name:'Students',exact:true}); if(await sb.count()) await sb.click();
  await page.getByRole('button',{name:'View profile for Ria Test',exact:true}).click(); await page.waitForTimeout(3000);
  await page.getByRole('button',{name:'Refresh Parent requests'}).first().click(); await page.waitForTimeout(3000); log((await L.text(page,6000)).split('\n').filter(l=>/claim|waiting|verified/i.test(l)).join('|'));
  await page.getByRole('checkbox',{name:'I verified the guardian and child match for Ria Test',exact:true}).click();
  await page.getByRole('button',{name:'Approve Parent connection for Ria Test',exact:true}).click();
  await page.getByText('Connection approved. Previously shared feedback is now available to this parent.',{exact:true}).waitFor({timeout:30000}); log('approved');
  const box=page.getByLabel('Message',{exact:true}); await box.waitFor({timeout:30000});
  await box.fill('Q55 fictional coach message for Ria Test family.'); await page.getByRole('button',{name:'Send message',exact:true}).click(); await page.waitForTimeout(3000); log('coach message sent');
}

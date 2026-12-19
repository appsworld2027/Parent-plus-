export default async function({page,L,log}){
  await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(2000);
  const sb=page.getByRole('button',{name:'Students',exact:true}); if(await sb.count()) await sb.click();
  await page.getByRole('button',{name:'View profile for Ria Q56 Test',exact:true}).click(); await page.waitForTimeout(3000);
  await page.getByRole('checkbox',{name:'I verified the guardian and child match for Ria Q56 Test',exact:true}).click();
  await page.getByRole('button',{name:'Approve Parent connection for Ria Q56 Test',exact:true}).click();
  await page.getByText('Connection approved. Previously shared feedback is now available to this parent.',{exact:true}).waitFor({timeout:30000}); log('approved');
  const box=page.getByLabel('Message',{exact:true}); await box.waitFor({timeout:30000});
  await box.fill('Q56 fictional coach message for Ria Q56 Test family.'); await page.getByRole('button',{name:'Send message',exact:true}).click(); await page.waitForTimeout(3000); log('coach message sent');
}

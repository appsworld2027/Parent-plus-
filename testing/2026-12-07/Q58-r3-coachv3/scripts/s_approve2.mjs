export default async function({coach:page,L,log}){
  await page.getByRole('checkbox',{name:'I verified the guardian and child match for Ria Q58 Test',exact:true}).click();
  await page.getByRole('button',{name:'Approve Parent connection for Ria Q58 Test',exact:true}).click();
  await page.getByText('Connection approved. Previously shared feedback is now available to this parent.',{exact:true}).waitFor({timeout:30000}); log('approved');
  const box=page.getByLabel('Message',{exact:true}); await box.waitFor({timeout:30000});
  await box.fill('Q58 fictional coach message for Ria Q58 Test family.'); await page.getByRole('button',{name:'Send message',exact:true}).click(); await page.waitForTimeout(3000); log('coach message sent');
}

export default async function({S,L,log}){
  const page=S.coach.page;
  await page.getByRole('button',{name:'Refresh Parent requests'}).click(); await page.waitForTimeout(2500);
  await page.getByRole('checkbox',{name:'I verified the guardian and child match for Ria Test',exact:true}).click();
  await page.getByRole('button',{name:'Approve Parent connection for Ria Test',exact:true}).click();
  await page.getByText('Connection approved. Previously shared feedback is now available to this parent.',{exact:true}).waitFor({timeout:30000}); log('approved');
}

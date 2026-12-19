export default async function({page,L,log}){
  await page.getByRole('button',{name:/menu/i}).first().click().catch(async()=>page.getByText('☰').click()); await page.waitForTimeout(1200);
  await page.getByText('Families',{exact:true}).first().click(); await page.waitForTimeout(3000);
  await page.getByText('Ria Sen').first().click(); await page.waitForTimeout(2500);
  const r=page.getByRole('button',{name:'Refresh Parent requests'}); if(await r.count()) await r.click(); await page.waitForTimeout(3000);
  await page.getByRole('checkbox',{name:'I verified the guardian and child match for Ria Sen'}).click();
  await page.getByRole('button',{name:'Approve Parent connection for Ria Sen'}).click(); await page.waitForTimeout(5000);
  const t=await L.text(page,3500); log('AFTER APPROVE: '+t.split('\n').filter(l=>/Not invited|Invited|Pending|Approved|Connected|not connected|they see|updates/i.test(l)).join(' | '));
  log('SHOT '+await L.shot(page,'QA-DEF-2002','after-approve'));
}

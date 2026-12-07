export default async function({page,L,log}){
  await page.getByRole('button',{name:/menu/i}).first().click().catch(async()=>page.getByText('☰').click()); await page.waitForTimeout(1200);
  await page.getByText('Families',{exact:true}).first().click(); await page.waitForTimeout(3000);
  await page.getByText('Ria Sen').first().click(); await page.waitForTimeout(2500);
  const hdr=async()=>{ const t=await L.text(page,3000); return t.split('\n').filter(l=>/Not invited|Invited|Pending|Approved|Connected|not connected|Connect/i.test(l)).join(' | '); };
  log('BEFORE: '+await hdr());
  await page.getByLabel('Invitation guardian email').fill('qa-q48-guardian-ria@example.test');
  await page.getByRole('checkbox',{name:'I checked the intended guardian email'}).click().catch(async()=>page.getByText('I checked the intended guardian email').click());
  await page.getByRole('button',{name:'Create Parent invitation'}).click(); await page.waitForTimeout(4000);
  log('AFTER CREATE: '+await hdr());
  log(await L.text(page,2500));
  log('SHOT '+await L.shot(page,'QA-DEF-2002','after-create'));
}

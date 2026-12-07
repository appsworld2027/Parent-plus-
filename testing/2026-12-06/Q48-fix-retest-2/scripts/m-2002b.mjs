export default async function({page,L,log}){
  await page.getByRole('button',{name:/menu/i}).first().click().catch(async()=>page.getByText('☰').click()); await page.waitForTimeout(1200);
  await page.getByText('Families',{exact:true}).first().click(); await page.waitForTimeout(3000);
  await page.getByText('Ria Sen').first().click(); await page.waitForTimeout(2500);
  await page.getByLabel('Invitation guardian email').fill('qa-q48-guardian-ria@example.test');
  await page.getByRole('checkbox',{name:'I checked the intended guardian email'}).click();
  await page.getByRole('button',{name:'Create Parent invitation'}).click(); await page.waitForTimeout(4000);
  const t=await L.text(page,4000); const m=t.match(/\b[0-9a-f]{64}\b/); globalThis.__inv=m&&m[0]; log('token captured: '+!!m);
  log('open parent link: '+await page.getByRole('button',{name:'Open separate Parent workspace'}).count()+' / '+await page.getByRole('link',{name:'Open separate Parent workspace'}).count());
}

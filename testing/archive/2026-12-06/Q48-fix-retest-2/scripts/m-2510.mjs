export default async function({page,L,log}){
  await page.getByRole('button',{name:/menu/i}).first().click().catch(async()=>page.getByText('☰').click());
  await page.waitForTimeout(1500);
  log(await L.text(page,900));
  const b=page.getByText('Settings and account').first(); await b.click(); await page.waitForTimeout(1500);
  log('--- after settings and account'); log(await L.text(page,700));
  const s=page.getByRole('button',{name:'Settings',exact:true}); if(await s.count()) { await s.first().click(); await page.waitForTimeout(1500); }
  log('--- inner'); log(await L.text(page,1200));
  log('SHOT '+await L.shot(page,'QA-DEF-2510','settings-inner'));
}

export default async function({page,L,log}){
  const ev=[]; L.trace(page,ev,/support_cases|open_support_case/);
  await page.getByRole('button',{name:'Menu',exact:true}).click(); await page.waitForTimeout(1200);
  log('MENU: '+JSON.stringify(await L.buttons(page)));
  await page.getByText('Support and safety',{exact:true}).first().click(); await page.waitForTimeout(3500);
  await L.shot(page,'QA-DEF-2907','01-support-screen'); log(await L.text(page,3500)); log(JSON.stringify(await L.buttons(page)));
  log(ev.join('\n'));
}

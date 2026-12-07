export default async function(S,log){
  const L=S.L; const page=S.pages.owner.page;
  await L.home(page);
  await page.getByRole('tab',{name:/Students/}).click(); await L.settle(page); await page.waitForTimeout(1500);
  log('STUDENTS',await L.texts(page,1200));
  await page.getByText('Ria Test',{exact:true}).first().click(); await page.waitForTimeout(4000); await L.settle(page);
  log('RIA',await L.texts(page,9000));
  log('INPUTS',JSON.stringify(await page.locator('input,textarea').evaluateAll(es=>es.map(e=>[e.getAttribute('aria-label'),e.placeholder,e.type]))));
  log('BUTTONS',JSON.stringify(await page.getByRole('button').allInnerTexts()));
  await L.shot(page,'Q42-explore','01-student-ria');
  await page.getByRole('tab',{name:/Schedule/}).click(); await L.settle(page); await page.waitForTimeout(1500);
  await page.getByRole('button',{name:'Add a class'}).click(); await page.waitForTimeout(2000);
  log('ADDCLASS',await L.texts(page,2500));
  log('INPUTS',JSON.stringify(await page.locator('input,textarea').evaluateAll(es=>es.map(e=>[e.getAttribute('aria-label'),e.placeholder,e.value]))));
  log(JSON.stringify(page.__log));
}

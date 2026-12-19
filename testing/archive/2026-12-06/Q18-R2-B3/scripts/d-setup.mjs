export default async function(S,log,[run]){
  const L=S.L; const email=`qa-q37-${run}-owner@example.test`; S.pw.owner=L.newPassword(); S.email={...(S.email||{}),owner:email};
  const {page}=await S.mk('owner');
  await L.signup(page,email,S.pw.owner,'Coach');
  if(await page.getByLabel('Your name').count()){
    await page.getByLabel('Your name').fill('Coach Q42 Test'); await page.getByLabel('Academy name').fill('Q42 Fictional Art Studio');
    await page.getByRole('button',{name:'Create my workspace'}).click(); await page.waitForTimeout(9000);
  }
  await page.getByLabel('Class name').fill('Q42 Art Sunday'); await page.getByLabel('Start time today').fill('07:00');
  await page.getByLabel('Children names').fill('Ria Test\nAarav Test\nKiara Test');
  await page.getByRole('button',{name:'Create my class'}).click(); await page.waitForTimeout(7000);
  log('AFTER QUICK',await L.texts(page,600)); await L.shot(page,'Q42-setup','01-class');
  log(email, JSON.stringify(page.__log));
}

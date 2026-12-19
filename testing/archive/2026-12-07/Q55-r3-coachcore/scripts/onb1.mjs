export default async function({page,L,log,typeLogin}){
  await typeLogin(page); await page.getByLabel('Your name',{exact:true}).waitFor({timeout:45000});
  await page.getByLabel('Your name',{exact:true}).fill('Meera Coach Test');
  await page.getByLabel('Academy name',{exact:true}).fill('Fictional R3 Q55 Studio');
  await page.getByRole('button',{name:'Create my workspace',exact:true}).click();
  await page.waitForTimeout(8000);
  await L.shot(page,'q55-setup','02-after-workspace');
  log(await L.text(page,3000)); log(JSON.stringify(await L.buttons(page)));
}

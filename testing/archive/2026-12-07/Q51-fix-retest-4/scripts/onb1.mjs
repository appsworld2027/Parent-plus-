export default async function({page,L,log,typeLogin}){
  await typeLogin(page); await page.getByLabel('Your name',{exact:true}).waitFor({timeout:45000});
  await page.getByLabel('Your name',{exact:true}).fill('Fictional Coach Q51');
  await page.getByLabel('Academy name',{exact:true}).fill('Fictional Clay Studio Q51 '+L.RUN);
  await page.getByRole('button',{name:'Create my workspace',exact:true}).click();
  await page.waitForTimeout(8000);
  await L.shot(page,'q51-setup','02-after-workspace');
  log(await L.text(page,3000)); log(JSON.stringify(await L.buttons(page)));
}

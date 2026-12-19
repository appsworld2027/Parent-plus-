export default async function({page,L,log,typeLogin}){
  await typeLogin(page,'coach');
  await page.getByLabel('Your name',{exact:true}).waitFor({timeout:45000});
  await page.getByLabel('Your name',{exact:true}).fill('Meera Q57 Test');
  await page.getByLabel('Academy name',{exact:true}).fill('Fictional R3 Q57 Studio');
  await page.getByRole('button',{name:'Create my workspace',exact:true}).click();
  await page.getByRole('tab',{name:'Students',exact:true}).waitFor({timeout:60000});
  await page.getByRole('tab',{name:'Students',exact:true}).click();
  await page.getByRole('button',{name:'Batches',exact:true}).click();
  await page.getByRole('button',{name:'Create a batch',exact:true}).click();
  await page.getByLabel('Batch name',{exact:true}).fill('Clay Juniors');
  await page.getByLabel('Room or location',{exact:true}).fill('Studio A');
  await page.getByLabel('Monthly fee (₹)',{exact:true}).fill('1500');
  await page.getByRole('button',{name:'Save batch',exact:true}).click(); await page.waitForTimeout(3000);
  await page.getByRole('button',{name:'Students',exact:true}).click();
  await page.getByRole('button',{name:'Add a student',exact:true}).click(); await page.waitForTimeout(800);
  log(JSON.stringify(await L.buttons(page)));
  await L.shot(page,'setup','student-form');
}

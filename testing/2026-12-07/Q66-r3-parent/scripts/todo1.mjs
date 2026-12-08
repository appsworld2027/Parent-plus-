export default async function({page,L,log}){
  const id='core-parent-workspace-X-002';
  await page.getByRole('tab',{name:/Parent Home|Home/}).first().click().catch(()=>{}); await page.waitForTimeout(1500);
  log(JSON.stringify((await L.buttons(page)).filter(b=>/Add|moment|todo|to-do/i.test(b))));
  const add=page.getByRole('button',{name:/Add.*to-?do|Add a to-do|Add to-do/i}).first(); if(await add.count()){ await add.click(); } else { await page.getByText('Family to-dos',{exact:true}).locator('xpath=following::*[@role="button"][1]').click().catch(e=>log('add err')); }
  await page.waitForTimeout(1500); log('form: '+JSON.stringify((await L.buttons(page)).filter(b=>/title|save|Save|To-do|todo|Cancel|Close/i.test(b))));
}

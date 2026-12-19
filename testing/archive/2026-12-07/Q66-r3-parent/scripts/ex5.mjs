export default async function({page,L,log,q}){
  await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(2500);
  await page.getByRole('button',{name:'Batches',exact:true}).click(); await page.waitForTimeout(2500);
  await page.getByRole('button',{name:'Create a batch',exact:true}).click(); await page.waitForTimeout(1500);
  log(await L.text(page,2500)); log(JSON.stringify(await L.buttons(page)));
}

export default async function({page,L,log}){
  await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(2000);
  await page.getByRole('button',{name:'Batches',exact:true}).click(); await page.waitForTimeout(2500);
  log(JSON.stringify(await L.buttons(page)));
  const b=page.getByRole('button',{name:/Clay Twins/}).first(); await b.click(); await page.waitForTimeout(3000);
  const t=await L.text(page,9000); const i=t.indexOf('rial'); log(t.slice(Math.max(0,i-200),i+800)); log(JSON.stringify(await L.buttons(page)));
}

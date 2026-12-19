export default async function({page,L,log,q}){
  { const b=page.getByRole('button',{name:'Back to fees',exact:true}); if(await b.count()){ await b.click(); await page.waitForTimeout(1500);} }
  await page.getByRole('tab',{name:'Fees',exact:true}).click(); await page.waitForTimeout(2000);
  await page.getByRole('button',{name:q.get('chip'),exact:true}).click(); await page.waitForTimeout(3000); log(await L.text(page,2500)); log(JSON.stringify(await L.buttons(page)));
}

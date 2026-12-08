export default async function({page,L,log,q}){
  { const b=page.getByRole('button',{name:'Back to fees',exact:true}); if(await b.count()){ await b.click(); await page.waitForTimeout(1500);} }
  await page.getByRole('tab',{name:'Fees',exact:true}).click(); await page.waitForTimeout(1500);
  await page.getByRole('button',{name:'Fee plan',exact:true}).click(); await page.waitForTimeout(2000);
  await page.getByRole('button',{name:q.get('batch'),exact:true}).first().click(); await page.waitForTimeout(1500);
  await page.getByLabel('New monthly fee in rupees',{exact:true}).fill(q.get('amt')); await page.getByLabel('Starts on (YYYY-MM-DD)',{exact:true}).fill(q.get('from'));
  await page.getByRole('button',{name:'Save new fee',exact:true}).click(); await page.waitForTimeout(4000);
  log((await L.text(page,3000)).split('\n').filter(l=>/fee|Fee|saved|₹/.test(l)).slice(0,8).join(' | '));
}

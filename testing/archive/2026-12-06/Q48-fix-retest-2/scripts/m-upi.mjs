export default async function({page,L,log}){
  await page.getByRole('tab',{name:'Fees',exact:true}).click(); await page.waitForTimeout(3000);
  await page.getByRole('button',{name:'Fee plan',exact:true}).click(); await page.waitForTimeout(2000);
  await page.getByLabel('UPI id',{exact:true}).fill('qa.q48@okbank'); await page.getByLabel('Name families see',{exact:true}).fill('Fictional Clay Studio');
  await page.getByRole('button',{name:'Save payment details'}).click(); await page.waitForTimeout(3000);
  log((await L.text(page,3000)).split('\n').filter(l=>/Saved|Not saved/.test(l)).join('|'));
}

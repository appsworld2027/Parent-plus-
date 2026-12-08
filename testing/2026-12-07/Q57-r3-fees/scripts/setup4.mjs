export default async function({page,L,log}){
  await page.reload({waitUntil:'networkidle'}); await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(1500);
  await page.getByRole('button',{name:'View profile for Vihaan Test',exact:true}).click(); await page.waitForTimeout(2000);
  await page.getByRole('button',{name:'Add batch to this student',exact:true}).click(); await page.waitForTimeout(1200);
  await page.getByRole('button',{name:/Clay Juniors/}).first().click(); await page.waitForTimeout(3000);
  log('V: '+(await L.lines(page,/Clay Juniors|not in a batch/i,3000)).slice(0,3).join(' | '));
  await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(1500);
  log((await L.text(page,900)).replace(/\n/g,' | '));
  await page.getByRole('tab',{name:'Fees',exact:true}).click(); await page.waitForTimeout(4000);
  log((await L.text(page,2500)).replace(/\n/g,' | ')); log(JSON.stringify(await L.buttons(page))); await L.shot(page,'setup','fees');
}

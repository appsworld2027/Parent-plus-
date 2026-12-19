export default async function({page,L,log}){
  await page.getByRole('tab',{name:'Today',exact:true}).click(); await page.waitForTimeout(9000);
  await page.getByRole('button',{name:/Open attendance for Clay Juniors at 16:0/}).click(); await page.waitForTimeout(4000);
  await page.getByRole('button',{name:'Mark all present'}).click(); await page.waitForTimeout(800);
  await page.getByRole('button',{name:'Save attendance to class'}).click(); await page.waitForTimeout(5000);
  log((await L.text(page,1500)).replace(/\n/g,' | ').slice(0,700)); log(JSON.stringify((await L.buttons(page)).slice(0,30)));
}

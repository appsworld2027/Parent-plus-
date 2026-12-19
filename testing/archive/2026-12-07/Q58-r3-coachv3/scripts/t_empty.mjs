export default async function({coach:page,L,log}){
  await page.getByRole('tab',{name:'Today',exact:true}).click(); await page.waitForTimeout(1500);
  log(await L.text(page,2500)); await L.shot(page,'coach-needs-you-X-022','01-empty-today');
  await L.shot(page,'coach-needs-you-X-005','01-empty');
}
